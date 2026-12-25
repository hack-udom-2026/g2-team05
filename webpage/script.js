// JavaScript: สิ่งที่เกิดขึ้นตอนกด
const input = document.querySelector("input");
const button = document.querySelector("button");
const list = document.querySelector("ul");

function addItem() {
  const text = input.value.trim();
  if (text === "") return;

  const li = document.createElement("li");
  li.textContent = text;
  makeEditable(li);
  list.appendChild(li);
  input.value = "";
}

function makeEditable(li) {
  const label = document.createElement("span");
  label.textContent = li.textContent;

  const del = document.createElement("button");
  del.textContent = "ลบ";
  del.addEventListener("click", (event) => {
    event.stopPropagation();
    li.remove();
  });

  label.addEventListener("click", () => {
    const text = prompt("แก้ชื่อการบ้าน", label.textContent);
    if (text !== null && text.trim() !== "") {
      label.textContent = text.trim();
    }
  });

  li.replaceChildren(label, " ", del);
}

document.querySelectorAll("li").forEach(makeEditable);

button.addEventListener("click", addItem);
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter") addItem();
});
