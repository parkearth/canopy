const by = (id) => document.getElementById(id);
const toggles = [...document.querySelectorAll("[data-deck]")];
const card = by("panel");
function show(id = "") {
  for (const b of toggles) {
    const on = b.dataset.deck === id;
    by(b.dataset.deck).hidden = !on;
    b.setAttribute("aria-expanded", String(on));
  }
}
export function openCard() {
  by("restore").hidden = false;
  show("panel");
}
export function clearCard() {
  by("restore").hidden = true;
  card.hidden = true;
  by("restore").setAttribute("aria-expanded", "false");
}
clearCard();
for (const b of toggles)
  b.onclick = () => show(by(b.dataset.deck).hidden ? b.dataset.deck : "");
by("quick").addEventListener("click", () => show(), true);
by("search").addEventListener("click", () => show(), true);
by("camera").addEventListener(
  "click",
  (e) => {
    if (e.target.closest("#layers,#macro")) show();
  },
  true,
);
by("scene").addEventListener("pointerdown", () => {
  if (card.hidden) show();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !document.querySelector("dialog").open) show();
});
