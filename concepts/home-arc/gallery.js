// Scales each live preview so a 1440×900 (or 390×800) page fits its frame.
(() => {
  "use strict";
  const ro = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      const f = target.querySelector("iframe");
      if (f) f.style.setProperty("--s", (target.clientWidth / +f.getAttribute("width")).toFixed(4));
    }
  });
  document.querySelectorAll(".g-frame").forEach((fr) => ro.observe(fr));
})();
