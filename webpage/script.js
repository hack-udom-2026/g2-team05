const input = document.querySelector("input");
const button = document.querySelector(".add-button");
const list = document.querySelector("ul");
const emptyLabel = document.querySelector(".empty-label");
const countLabel = document.querySelector("#count");
const navAction = document.querySelector(".nav-action");
const bulkBar = document.querySelector("#bulkBar");
const selectAll = document.querySelector("#selectAll");
const editInput = document.querySelector("#editInput");
const editSelectedButton = document.querySelector("#editSelected");
const markDoneButton = document.querySelector("#markDone");
const markUndoneButton = document.querySelector("#markUndone");
const deleteSelectedButton = document.querySelector("#deleteSelected");
const checkIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

let currentItems = [];
const selected = new Set();

async function addItem() {
  const text = input.value.trim();
  if (text === "") return;

  const res = await fetch("/api/items", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: text }),
  });
  if (res.ok) {
    input.value = "";
    loadItems();
  }
}

function syncBulkBar() {
  const editing = document.body.classList.contains("editing");
  bulkBar.hidden = !editing;
  const hasSelected = selected.size > 0;
  editSelectedButton.disabled = !hasSelected || editInput.value.trim() === "";
  markDoneButton.disabled = !hasSelected;
  markUndoneButton.disabled = !hasSelected;
  deleteSelectedButton.disabled = !hasSelected;
  selectAll.checked = editing && currentItems.length > 0 && selected.size === currentItems.length;
  selectAll.indeterminate = selected.size > 0 && selected.size < currentItems.length;
}

function makeEditable(li, item) {
  const select = document.createElement("input");
  select.type = "checkbox";
  select.className = "select-box";
  select.checked = selected.has(item.id);
  select.setAttribute("aria-label", `เลือก ${item.title}`);
  select.addEventListener("change", () => {
    if (select.checked) selected.add(item.id);
    else selected.delete(item.id);
    syncBulkBar();
  });

  const check = document.createElement("button");
  check.className = "check-button" + (item.done ? " is-done" : "");
  check.setAttribute("aria-label", item.done ? "ยังไม่เสร็จ" : "ทำเสร็จแล้ว");
  check.innerHTML = checkIcon;
  check.addEventListener("click", async () => {
    const res = await fetch(`/api/items/${item.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done: !item.done }),
    });
    if (res.ok) loadItems();
  });

  const label = document.createElement("span");
  label.className = "item-title" + (item.done ? " is-done" : "");
  label.textContent = item.title;
  label.addEventListener("click", async () => {
    const text = prompt("แก้ชื่อการบ้าน", label.textContent);
    if (text === null || text.trim() === "") return;
    const res = await fetch(`/api/items/${item.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: text.trim() }),
    });
    if (res.ok) loadItems();
  });

  li.replaceChildren(select, check, label);
}

async function loadItems() {
  const res = await fetch("/api/items");
  currentItems = await res.json();
  for (const id of selected) {
    if (!currentItems.some((item) => item.id === id)) selected.delete(id);
  }
  list.replaceChildren();
  emptyLabel.hidden = currentItems.length > 0;
  countLabel.textContent = `${currentItems.length} รายการ`;
  for (const item of currentItems) {
    const li = document.createElement("li");
    makeEditable(li, item);
    list.appendChild(li);
  }
  syncBulkBar();
}

async function editSelected() {
  const title = editInput.value.trim();
  if (title === "" || selected.size === 0) return;
  for (const id of selected) {
    await fetch(`/api/items/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
  }
  editInput.value = "";
  selected.clear();
  loadItems();
}

async function updateSelected(done) {
  for (const id of selected) {
    await fetch(`/api/items/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done }),
    });
  }
  selected.clear();
  loadItems();
}

async function deleteSelected() {
  for (const id of selected) {
    await fetch(`/api/items/${id}`, { method: "DELETE" });
  }
  selected.clear();
  loadItems();
}

loadItems();

button.addEventListener("click", addItem);
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter") addItem();
});

navAction.addEventListener("click", () => {
  const editing = document.body.classList.toggle("editing");
  navAction.textContent = editing ? "เสร็จสิ้น" : "แก้ไข";
  editInput.value = "";
  selected.clear();
  syncBulkBar();
});

selectAll.addEventListener("change", () => {
  selected.clear();
  if (selectAll.checked) {
    for (const item of currentItems) selected.add(item.id);
  }
  for (const box of document.querySelectorAll(".select-box")) box.checked = selectAll.checked;
  syncBulkBar();
});

editInput.addEventListener("input", syncBulkBar);
editSelectedButton.addEventListener("click", editSelected);
markDoneButton.addEventListener("click", () => updateSelected(true));
markUndoneButton.addEventListener("click", () => updateSelected(false));
deleteSelectedButton.addEventListener("click", deleteSelected);

const navbar = document.querySelector(".navbar");
function updateNavbar() {
  navbar.classList.toggle("scrolled", window.scrollY > 40);
}
window.addEventListener("scroll", updateNavbar);
updateNavbar();

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let pointerX = -100;
let pointerY = -100;
let lastSparkX = -100;
let lastSparkY = -100;
let movingUntil = 0;

function emitSparks(x, y, count) {
  for (let i = 0; i < count; i++) {
    const spark = document.createElement("span");
    spark.className = "spark";
    spark.style.left = `${x + (Math.random() * 16 - 8)}px`;
    spark.style.top = `${y + (Math.random() * 16 - 8)}px`;
    spark.style.setProperty("--size", `${4 + Math.random() * 6}px`);
    spark.style.setProperty("--dx", `${Math.round(Math.random() * 40 - 20)}px`);
    spark.style.setProperty("--dy", `${Math.round(-18 - Math.random() * 42)}px`);
    document.body.appendChild(spark);
    setTimeout(() => spark.remove(), 700);
  }
}

window.addEventListener("pointermove", (event) => {
  if (reducedMotion.matches) return;
  pointerX = event.clientX;
  pointerY = event.clientY;
  movingUntil = performance.now() + 250;
  const dx = pointerX - lastSparkX;
  const dy = pointerY - lastSparkY;
  if (dx * dx + dy * dy < 36) return;
  lastSparkX = pointerX;
  lastSparkY = pointerY;
  emitSparks(pointerX, pointerY, 2);
});

setInterval(() => {
  if (reducedMotion.matches || performance.now() > movingUntil) return;
  emitSparks(pointerX, pointerY, 1);
}, 40);

const ultrons = document.querySelector("#ultrons");
const ultronColors = ["#c8d6e5", "#9fb3c8", "#ff6b7a", "#d7e3ee", "#ff9466"];
const ultronSvg = `<svg viewBox="0 0 64 80">
  <path class="ultron-horn" d="M18 16L10 4l14 8M46 16l8-12-14 8"/>
  <path class="ultron-head" d="M32 8l16 6 6 18-4 28-18 14-18-14-4-28 6-18z"/>
  <path class="ultron-crest" d="M32 8v18M16 30l16-4 16 4"/>
  <path class="ultron-eye" d="M17 35l12 2-2 6-9-2zM47 35l-12 2 2 6 9-2z"/>
  <path class="ultron-mouth" d="M24 54l8 4 8-4"/>
</svg>`;

for (let i = 0; i < 24; i++) {
  const ultron = document.createElement("div");
  ultron.className = "ultron";
  ultron.style.left = `${Math.random() * 100}%`;
  ultron.style.top = `${Math.random() * 100}%`;
  ultron.style.setProperty("--size", `${28 + Math.random() * 44}px`);
  ultron.style.setProperty("--color", ultronColors[i % ultronColors.length]);
  ultron.style.setProperty("--opacity", `${0.55 + Math.random() * 0.35}`);
  ultron.style.setProperty("--drift", `${Math.round(Math.random() * 60 - 30)}px`);
  ultron.style.setProperty("--duration", `${3.5 + Math.random() * 4}s`);
  ultron.style.animationDelay = `${-Math.random() * 6}s`;
  ultron.innerHTML = ultronSvg;
  ultrons.appendChild(ultron);
}
