/* This copy is laid out for a computer: a way back to the portfolio on the title and pause screens, and a word to visitors on a phone. */
(function (G) {
  "use strict";
  const back = document.getElementById("back"), pc = document.getElementById("pc");
  if (matchMedia("(hover: none) and (pointer: coarse)").matches) { pc.style.display = "flex"; document.getElementById("pc-go").addEventListener("click", () => { pc.style.display = "none"; }); }
  setInterval(() => { const c = G.current, on = !!c && (c.paused === true || (c.sys && c.sys.settings.key === "Title")); back.style.display = on ? "block" : "none"; }, 200);
})(window.G);
