const main = document.querySelector("main"),
  toggle = document.querySelector(".moonbutton"),
  guide = document.querySelector("aside"),
  quit = document.querySelector(".close"),
  lunar = document.querySelector(".lunar");
const ticks = document.getElementById("ticks");
for (let n = 0; n < 120; n++) {
  const tick = document.createElementNS("http://www.w3.org/2000/svg", "path");
  tick.setAttribute(
    "d",
    "M100 11v" + (n % 10 === 0 ? 7 : n % 5 === 0 ? 5 : 2.4),
  );
  tick.setAttribute("transform", "rotate(" + n * 3 + " 100 100)");
  tick.setAttribute("stroke-width", n % 5 === 0 ? "1" : ".52");
  ticks.append(tick);
}
document
  .querySelector(".scene")
  .style.setProperty(
    "--skylight",
    'url("' + document.querySelector(".picture img").src + '")',
  );
let timer,
  locked = false;
function show(on) {
  clearTimeout(timer);
  main.classList.toggle("open", on);
  guide.inert = !on;
  toggle.setAttribute("aria-expanded", String(on));
  toggle.tabIndex = on ? -1 : 0;
  if (!on) {
    locked = false;
    guide.scrollTop = 0;
  }
}
function closeGuide() {
  show(false);
  toggle.focus({ preventScroll: true });
}
toggle.addEventListener("pointerenter", (e) => {
  if (e.pointerType === "mouse") timer = setTimeout(() => show(true), 180);
});
toggle.addEventListener("click", () => {
  if (locked) {
    closeGuide();
    return;
  }
  locked = true;
  show(true);
  quit.focus({ preventScroll: true });
  if (document.activeElement !== quit)
    requestAnimationFrame(() => {
      if (!guide.inert && !guide.contains(document.activeElement))
        quit.focus({ preventScroll: true });
    });
});
lunar.addEventListener("pointerleave", () => {
  clearTimeout(timer);
  if (!locked) timer = setTimeout(() => show(false), 280);
});
lunar.addEventListener("pointerenter", () => clearTimeout(timer));
guide.addEventListener("pointerenter", () => clearTimeout(timer));
guide.addEventListener("focusin", () => {
  locked = true;
  clearTimeout(timer);
});
guide.addEventListener("pointerdown", () => {
  locked = true;
  clearTimeout(timer);
});
quit.addEventListener("click", closeGuide);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !guide.inert) closeGuide();
});
document.addEventListener("pointerdown", (e) => {
  if (!lunar.contains(e.target)) show(false);
});
document.addEventListener("focusin", (e) => {
  if (!lunar.contains(e.target)) show(false);
});
