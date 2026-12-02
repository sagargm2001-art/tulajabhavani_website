// Life journey (/life-journey): draws the road as you scroll, walks Riya along it and counts the documents collected.
// Progressive enhancement only: without this file the page is a plain vertical timeline.
// No innerHTML anywhere (strict CSP with Trusted Types): it only sets attributes, classes and CSSOM styles.
(() => {
  "use strict";
  const root = document.querySelector("[data-journey]");
  if (!root || !("IntersectionObserver" in window)) return;
  const way = root.querySelector(".jr-way");
  const svg = way && way.querySelector(".jr-road");
  const fill = svg && svg.querySelector(".jr-road-fill");
  if (!fill || typeof fill.getTotalLength !== "function") return;
  const paths = Array.from(svg.querySelectorAll("path"));
  const grad = svg.querySelector("linearGradient");
  const avatar = way.querySelector(".jr-avatar");
  const stages = Array.from(way.querySelectorAll(".jr-stage"));
  const marks = stages.map((s) => s.querySelector(".jr-mark"));
  const sizes = stages.map((s) => s.querySelectorAll(".jr-chips li").length);
  const total = sizes.reduce((a, b) => a + b, 0);
  const pill = root.querySelector(".jr-pill");
  const countEl = pill.querySelector("[data-count]");
  const bar = pill.querySelector(".jr-pill-bar i");
  const end = document.querySelector(".jr-end");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wide = window.matchMedia("(min-width: 880px)");

  root.classList.add("js");
  if (!reduce) { root.classList.add("anim"); if (end) end.classList.add("anim"); }
  svg.removeAttribute("hidden");
  pill.hidden = false;
  avatar.hidden = reduce; // with reduced motion the road is simply drawn in full and nothing travels

  let lut = [], len = 0, H = 0, ys = [], reached = -2, raf = 0, rq = 0;
  const f = (v) => Math.round(v * 10) / 10;

  // Build the winding road through the centre of every stage marker, then sample it once
  // so scrolling only needs a lookup (y → length along the road, x).
  const layout = () => {
    rq = 0;
    const box = way.getBoundingClientRect();
    H = box.height;
    const pts = marks.map((m) => {
      const r = m.getBoundingClientRect();
      return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top];
    });
    ys = pts.map((p) => p[1]);
    const amp = wide.matches ? 76 : 14;
    let d = `M${f(pts[0][0])} 0V${f(pts[0][1])}`;
    for (let i = 1; i < pts.length; i++) {
      const [x1, y1] = pts[i - 1], [x2, y2] = pts[i], dy = y2 - y1, s = i % 2 ? amp : -amp;
      d += `C${f(x1 + s)} ${f(y1 + dy * 0.36)} ${f(x2 + s)} ${f(y2 - dy * 0.36)} ${f(x2)} ${f(y2)}`;
    }
    d += `V${f(H)}`;
    svg.setAttribute("viewBox", `0 0 ${f(box.width)} ${f(H)}`);
    paths.forEach((p) => p.setAttribute("d", d));
    grad.setAttribute("y2", String(f(H)));
    len = fill.getTotalLength();
    if (reduce) { fill.style.strokeDasharray = "none"; }
    else fill.style.strokeDasharray = `${f(len)} ${f(len + 10)}`;
    lut = [];
    const n = Math.max(80, Math.round(len / 8));
    for (let k = 0; k <= n; k++) {
      const l = (len * k) / n, p = fill.getPointAtLength(l);
      lut.push([p.y, l, p.x]);
    }
    update();
  };

  const setReached = (n) => {
    const up = n > reached;
    reached = n;
    stages.forEach((s, i) => s.classList.toggle("on", i <= n));
    const i = Math.max(0, n);
    avatar.className = "jr-avatar lj-" + (i + 1);
    avatar.dataset.age = stages[i].dataset.age;
    let c = 0;
    for (let k = 0; k <= n; k++) c += sizes[k];
    countEl.textContent = String(c);
    bar.style.transform = `scaleX(${total ? c / total : 0})`;
    if (up && n >= 0 && !reduce) {
      pill.classList.remove("bump");
      requestAnimationFrame(() => pill.classList.add("bump"));
    }
  };

  // Point on the road at height y: [length along the road, x]
  const at = (y) => {
    let lo = 0, hi = lut.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (lut[m][0] <= y) lo = m; else hi = m;
    }
    const a = lut[lo], b = lut[hi];
    const t = b[0] > a[0] ? Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))) : 0;
    return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  };

  // The "playhead" sits a little below the middle of the screen: whatever has passed it is collected.
  const update = () => {
    raf = 0;
    if (!lut.length) return;
    const top = way.getBoundingClientRect().top;
    const y = Math.min(H, Math.max(0, window.innerHeight * 0.58 - top));
    if (!reduce) {
      fill.style.strokeDashoffset = String(f(len - at(y)[0]));
      // Riya stops just before the end of the road instead of sliding under the finale card
      const ay = Math.min(y, H - avatar.offsetHeight / 2 - 10);
      avatar.style.transform = `translate(${f(at(ay)[1])}px,${f(ay)}px)`;
    }
    let n = -1;
    for (let i = 0; i < ys.length; i++) if (ys[i] <= y + 2) n = i;
    if (n !== reached) setReached(n);
  };

  window.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  const relayout = () => { if (!rq) rq = requestAnimationFrame(layout); };
  if ("ResizeObserver" in window) new ResizeObserver(relayout).observe(way);
  else window.addEventListener("resize", relayout, { passive: true });
  if (wide.addEventListener) wide.addEventListener("change", relayout);

  // Entrances: each stage (and the finale) slides in once when it reaches the screen.
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in");
    io.unobserve(e.target);
  }), { rootMargin: "0px 0px -10% 0px", threshold: 0.1 });
  stages.forEach((s) => io.observe(s));
  if (end) io.observe(end);

  layout();
})();
