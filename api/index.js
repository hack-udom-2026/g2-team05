import express from "express";
import { createServer } from "node:http";
import { httpServerHandler } from "cloudflare:node";
import { env } from "cloudflare:workers";

const app = express();
app.use(express.json());

let dbReady;
function ensureDb() {
  if (!dbReady) {
    dbReady = (async () => {
      await env.DB.prepare(`CREATE TABLE IF NOT EXISTS items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        done INTEGER NOT NULL DEFAULT 0
      )`).run();
      const row = await env.DB.prepare("SELECT COUNT(*) AS count FROM items").first();
      if (row.count === 0) {
        const starter = [
          "ทำรายงานวิทยาศาสตร์",
          "อ่านหนังสือภาษาไทย บทที่ 3",
          "ทำโจทย์คณิตศาสตร์ หน้า 42",
        ];
        for (const title of starter) {
          await env.DB.prepare("INSERT INTO items (title) VALUES (?)").bind(title).run();
        }
      }
    })();
  }
  return dbReady;
}

function formatItem(row) {
  return { ...row, done: row.done === 1 };
}

app.get("/api/items", async (req, res) => {
  await ensureDb();
  const { results } = await env.DB.prepare("SELECT id, title, done FROM items ORDER BY id").all();
  res.json(results.map(formatItem));
});

app.post("/api/items", async (req, res) => {
  await ensureDb();
  const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
  if (title === "") return res.status(400).json({ error: "ชื่อการบ้านต้องไม่ว่าง" });
  const row = await env.DB.prepare("INSERT INTO items (title) VALUES (?) RETURNING *")
    .bind(title)
    .first();
  res.status(201).json(formatItem(row));
});

app.put("/api/items/:id", async (req, res) => {
  await ensureDb();
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(404).json({ error: "ไม่พบรายการ" });
  let title = null;
  if (typeof req.body?.title === "string") {
    title = req.body.title.trim();
    if (title === "") return res.status(400).json({ error: "ชื่อการบ้านต้องไม่ว่าง" });
  }
  const done = typeof req.body?.done === "boolean" ? (req.body.done ? 1 : 0) : null;
  const row = await env.DB.prepare(
    "UPDATE items SET title = COALESCE(?, title), done = COALESCE(?, done) WHERE id = ? RETURNING *"
  ).bind(title, done, id).first();
  if (!row) return res.status(404).json({ error: "ไม่พบรายการ" });
  res.json(formatItem(row));
});

app.delete("/api/items/:id", async (req, res) => {
  await ensureDb();
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(404).json({ error: "ไม่พบรายการ" });
  const result = await env.DB.prepare("DELETE FROM items WHERE id = ?").bind(id).run();
  if (result.meta.changes === 0) return res.status(404).json({ error: "ไม่พบรายการ" });
  res.status(204).end();
});

createServer(app).listen(8080);
export default httpServerHandler({ port: 8080 });
