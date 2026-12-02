// Illustrations for the life-journey page (/life-journey). Flat, in-house SVG, no external images.
// Scenes are 240×200 and follow "Riya" from her first school day to her grandchildren. build.mjs inlines them.
const SKIN = "#c98b5a", HAIR = "#2a2238", INK = "#2a2238", GREY = "#d5dae2";
const r1 = (v) => Math.round(v * 10) / 10;
const limb = (x1, y1, x2, y2, c, w) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const curve = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const hand = (x, y, r = 4.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${SKIN}"/>`;
const foot = (x, y, c = "#12306b", rx = 6.5) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="3.4" fill="${c}"/>`;
const face = (x, y, r) => {
  const e = r1(Math.max(1.5, r * 0.12)), ex = r1(r * 0.36), ey = r1(y + r * 0.12), ch = r1(r * 0.6), cy = r1(y + r * 0.44), cr = r1(r * 0.19);
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${SKIN}"/>`
    + `<circle cx="${r1(x - ex)}" cy="${ey}" r="${e}" fill="${INK}"/><circle cx="${r1(x + ex)}" cy="${ey}" r="${e}" fill="${INK}"/>`
    + `<circle cx="${r1(x - ch)}" cy="${cy}" r="${cr}" fill="#ef8f78" opacity=".55"/><circle cx="${r1(x + ch)}" cy="${cy}" r="${cr}" fill="#ef8f78" opacity=".55"/>`
    + curve(`M${r1(x - r * 0.26)} ${r1(y + r * 0.46)}q${r1(r * 0.26)} ${r1(r * 0.24)} ${r1(r * 0.52)} 0`, INK, r1(Math.max(1.3, r * 0.1)));
};
// hair over the top of the head, swept to one side
const fringe = (x, y, r, c = HAIR) => `<path d="M${r1(x - r - 1)} ${r1(y + r * 0.15)}C${r1(x - r - 1)} ${r1(y - r * 1.36)} ${r1(x + r + 1)} ${r1(y - r * 1.36)} ${r1(x + r + 1)} ${r1(y + r * 0.15)}C${r1(x + r * 0.7)} ${r1(y - r * 0.42)} ${r1(x - r * 0.25)} ${r1(y - r * 0.72)} ${r1(x - r - 1)} ${r1(y + r * 0.15)}Z" fill="${c}"/>`;
const head = (x, y, r, c = HAIR) => face(x, y, r) + fringe(x, y, r, c);
const glasses = (x, y, r) => { const ex = r1(r * 0.36), ey = r1(y + r * 0.12), gr = r1(r * 0.29); return `<g fill="none" stroke="${INK}" stroke-width="1.5"><circle cx="${r1(x - ex)}" cy="${ey}" r="${gr}"/><circle cx="${r1(x + ex)}" cy="${ey}" r="${gr}"/><path d="M${r1(x - ex + gr)} ${ey}h${r1(2 * ex - 2 * gr)}"/></g>`; };
const sparkle = (x, y, s = 1, c = "#ffc928") => `<path d="M${x} ${r1(y - 7 * s)}q${r1(1.2 * s)} ${r1(5.8 * s)} ${r1(7 * s)} ${r1(7 * s)}q${r1(-5.8 * s)} ${r1(1.2 * s)} ${r1(-7 * s)} ${r1(7 * s)}q${r1(-1.2 * s)} ${r1(-5.8 * s)} ${r1(-7 * s)} ${r1(-7 * s)}q${r1(5.8 * s)} ${r1(-1.2 * s)} ${r1(7 * s)} ${r1(-7 * s)}z" fill="${c}"/>`;
const heart = (x, y, s = 1, c = "#c8325a") => `<path d="M${x} ${y}c${r1(-2 * s)}-${r1(4 * s)}-${r1(9 * s)}-${r1(3.5 * s)}-${r1(9 * s)} ${r1(1.5 * s)} 0 ${r1(4.5 * s)} ${r1(9 * s)} ${r1(9 * s)} ${r1(9 * s)} ${r1(9 * s)}s${r1(9 * s)}-${r1(4.5 * s)} ${r1(9 * s)}-${r1(9 * s)}c0-${r1(5 * s)}-${r1(7 * s)}-${r1(5.5 * s)}-${r1(9 * s)}-${r1(1.5 * s)}z" fill="${c}"/>`;
// soft backdrop disc (coloured per stage in journey.css) and a ground shadow
const scene = (body) => `<svg viewBox="0 0 240 200" focusable="false"><circle class="jr-blob" cx="120" cy="100" r="86" fill="#eef2f8"/><ellipse cx="120" cy="186" rx="84" ry="6" fill="#0f1f3d" opacity=".08"/>${body}</svg>`;

const scenes = [
  // 1 · Birth & school admission: Riya, 4, with a school bag in front of her school
  scene(
    `<path d="M30 104 70 76l40 28z" fill="#f26f21"/><rect x="36" y="102" width="68" height="82" rx="2" fill="#fff" stroke="#e5d7c8"/>`
    + `<g fill="#cfe0f7"><rect x="44" y="114" width="14" height="13" rx="2"/><rect x="82" y="114" width="14" height="13" rx="2"/><rect x="44" y="137" width="14" height="13" rx="2"/><rect x="82" y="137" width="14" height="13" rx="2"/></g>`
    + `<path d="M61 184v-22a9 9 0 0 1 18 0v22z" fill="#12306b"/><circle cx="70" cy="93" r="6" fill="#fff"/>${curve("M70 90v3.5l2.2 1.6", "#12306b", 1.6)}`
    + `${limb(70, 76, 70, 56, "#12306b", 2)}<path d="M70 56.5l15 5-15 5z" fill="#138808"/>`
    + `<rect x="142" y="127" width="36" height="31" rx="8" fill="#f26f21"/>`
    + `${limb(155, 160, 155, 178, SKIN, 6)}${limb(165, 160, 165, 178, SKIN, 6)}${foot(154, 181)}${foot(166, 181)}`
    + `<path d="M151 131h18l7.5 31h-33z" fill="#12306b"/><path d="M153 131l7 7.5 7-7.5z" fill="#fff"/>`
    + `${curve("M152.5 133l-4 13M167.5 133l4 13", "#ffc928", 3)}`
    + `${limb(151, 135, 143, 151, SKIN, 5.5)}${limb(169, 135, 177, 149, SKIN, 5.5)}`
    + `<rect x="174.5" y="146" width="9" height="16" rx="3.5" fill="#0c8a96"/><rect x="176.5" y="143" width="5" height="4" rx="1.5" fill="#12306b"/>`
    + `<circle cx="146.5" cy="112" r="5.5" fill="${HAIR}"/><circle cx="173.5" cy="112" r="5.5" fill="${HAIR}"/><circle cx="145" cy="106.5" r="2.8" fill="#f26f21"/><circle cx="175" cy="106.5" r="2.8" fill="#f26f21"/>`
    + head(160, 117, 13)
    + sparkle(196, 70, 0.9) + sparkle(120, 52, 0.6, "#f26f21"),
  ),
  // 2 · College: the graduate with her degree held high
  scene(
    `<rect x="44" y="166" width="54" height="13" rx="2" fill="#12306b"/><rect x="49" y="153" width="46" height="13" rx="2" fill="#f26f21"/><rect x="42" y="140" width="50" height="13" rx="2" fill="#138808"/>`
    + `<path d="M50 172.5h40M55 159.5h34M48 146.5h38" stroke="#fff" stroke-width="1.6" opacity=".55"/><path d="M60 140v-6a8 8 0 0 1 16 0v6" fill="none" stroke="#c2410c" stroke-width="2.4"/>`
    + `${curve("M138 72c11 5 13 24 4 36", HAIR, 9)}`
    + `<path d="M112 96q16-7 32 0l9 84h-50z" fill="#12306b"/>${foot(120, 182, "#0b1f4a")}${foot(136, 182, "#0b1f4a")}`
    + `<path d="M120.5 96.5l-3.5 46h7l2.6-44zM135.5 96.5l3.5 46h-7l-2.6-44z" fill="#f26f21"/><path d="M122 95l6 9.5 6-9.5z" fill="#fff"/>`
    + `${limb(114, 102, 106, 139, "#12306b", 9)}${hand(106, 142)}${limb(142, 102, 158, 82, "#12306b", 9)}${hand(160, 79)}`
    + `<g transform="rotate(-35 170 70)"><rect x="157" y="65.5" width="32" height="9" rx="4.5" fill="#fff" stroke="#dccfc0"/><rect x="171" y="64.5" width="4.5" height="11" fill="#c8325a"/></g>`
    + head(128, 78, 15)
    + `<path d="M105 63l23-10 23 10-23 10z" fill="#0b1f4a"/><path d="M115 66v7.5c7.5 4 18.5 4 26 0V66l-13 5.5z" fill="#0b1f4a"/>${limb(151, 63, 151, 76, "#ffc928", 2)}<circle cx="151" cy="78" r="2.8" fill="#ffc928"/>`
    + sparkle(190, 46, 1) + sparkle(204, 78, 0.6) + sparkle(178, 98, 0.5, "#f26f21"),
  ),
  // 3 · First job: ID badge, passport in hand, the Bandra–Worli Sea Link behind her
  scene(
    `<circle cx="184" cy="54" r="15" fill="#ffd77a" opacity=".85"/>`
    + `${curve("M30 170q10-5 20 0t20 0 20 0 20 0 20 0", "#9fc3e6", 2.2)}`
    + `<g stroke="#b9c8e3" stroke-width="1.3"><path d="M76 88 34 150M76 93 47 150M76 98 60 150M76 88l42 62M76 93l29 57M76 98l16 52"/></g>`
    + `${limb(24, 150, 132, 150, "#8ea6cf", 4)}<path d="M70 150l6-66 6 66" fill="none" stroke="#7d97c4" stroke-width="4.5" stroke-linejoin="round"/>${limb(48, 152, 48, 168, "#8ea6cf", 3)}${limb(106, 152, 106, 168, "#8ea6cf", 3)}`
    + `<circle cx="173" cy="70" r="7.5" fill="${HAIR}"/>`
    + `${limb(153, 146, 151, 177, "#4a5873", 9)}${limb(167, 146, 169, 177, "#4a5873", 9)}${foot(150, 181, "#0f1f3d", 7)}${foot(170, 181, "#0f1f3d", 7)}`
    + `<path d="M143 96q17-7 34 0l3.5 53h-41z" fill="#12306b"/><path d="M154 95.5l6 13 6-13z" fill="#f26f21"/>`
    + `${curve("M154 96.5l6 21 6-21", "#ffc928", 2)}<rect x="154" y="117" width="12" height="15" rx="2" fill="#fff" stroke="#d6dce8"/><rect x="154" y="117" width="12" height="4" rx="1" fill="#0c8a96"/><circle cx="160" cy="125.5" r="2.4" fill="#c9d3e3"/>`
    + `${limb(144, 101, 137, 129, "#12306b", 9)}<rect x="125" y="127" width="14" height="18" rx="2" fill="#1d3a7a"/><rect x="128.5" y="132" width="7" height="1.8" fill="#ffc928"/>${hand(137, 132)}`
    + `${limb(176, 101, 183, 127, "#12306b", 9)}<path d="M174 134h21a3 3 0 0 1 3 3v15a3 3 0 0 1-3 3h-21a3 3 0 0 1-3-3v-15a3 3 0 0 1 3-3z" fill="#a1430f"/>${curve("M180 134v-3.5h9.5v3.5", "#a1430f", 2.2)}${hand(184, 130)}`
    + head(160, 79, 15),
  ),
  // 4 · Marriage: Riya and Arjun with garlands under a marigold toran
  scene(
    `${curve("M30 38q90 28 180 0", "#7a4a21", 1.4)}`
    + `<path d="M30 38q90 28 180 0" fill="none" stroke="#f59e0b" stroke-width="9" stroke-dasharray="0 13" stroke-linecap="round"/>`
    + `<g fill="#138808"><path d="M56 46c-4.5 6-4.5 12 0 17 4.5-5 4.5-11 0-17zM92 51c-4.5 6-4.5 12 0 17 4.5-5 4.5-11 0-17zM128 52c-4.5 6-4.5 12 0 17 4.5-5 4.5-11 0-17zM164 49c-4.5 6-4.5 12 0 17 4.5-5 4.5-11 0-17zM194 43c-4.5 6-4.5 12 0 17 4.5-5 4.5-11 0-17z"/></g>`
    + heart(120, 76, 0.8)
    // Riya
    + `<circle cx="86" cy="78" r="7.5" fill="${HAIR}"/><path d="M80.5 72.5a8.5 8.5 0 0 0 1.5 11" fill="none" stroke="#fff" stroke-width="2.8" stroke-dasharray="0 4" stroke-linecap="round"/>`
    + `${foot(93, 183, "#c2410c", 5.5)}${foot(105, 183, "#c2410c", 5.5)}<path d="M82 100q16-7 32 0l10 82h-52z" fill="#c8325a"/>${limb(74, 176, 122, 176, "#ffc928", 4)}${limb(83, 101, 114, 134, "#ffc928", 5)}`
    + `${limb(84, 105, 78, 137, SKIN, 6)}${limb(76.5, 131, 81.5, 131, "#ffc928", 2.6)}${limb(112, 105, 121, 128, SKIN, 6)}`
    + `<path d="M86 100q12 30 24 0" fill="none" stroke="#f59e0b" stroke-width="6" stroke-dasharray="0 6" stroke-linecap="round"/>`
    + head(98, 83, 15) + `<circle cx="98" cy="76.8" r="1.9" fill="#c8325a"/>`
    // Arjun
    + `${limb(137, 158, 136, 178, "#f1e4c8", 8)}${limb(151, 158, 152, 178, "#f1e4c8", 8)}${foot(135, 182, "#c2410c", 6)}${foot(153, 182, "#c2410c", 6)}`
    + `<path d="M128 98q16-7 32 0l5 62h-42z" fill="#fff6e3" stroke="#eadcbf"/>${limb(144, 99, 144, 150, "#eadcbf", 1.4)}`
    + `${limb(131, 104, 123, 128, "#fff6e3", 8)}${limb(157, 104, 164, 135, "#fff6e3", 8)}${hand(164, 138)}${hand(122, 130)}`
    + `<path d="M132 98q12 30 24 0" fill="none" stroke="#f26f21" stroke-width="6" stroke-dasharray="0 6" stroke-linecap="round"/>`
    + face(144, 79, 15)
    + `<path d="M127.5 74c0-21 33-21 33 0-6-4-27-4-33 0z" fill="#f26f21"/>${curve("M130 68.5q14-6 28 0", "#ffc928", 2)}${curve("M155 62q9-9 4-19", "#c2410c", 3)}<circle cx="144" cy="64.5" r="2.6" fill="#ffc928"/>`,
  ),
  // 5 · A home of her own: the key held high in front of the new house
  scene(
    `<path d="M30 108 82 70l52 38z" fill="#138808"/><rect x="38" y="104" width="88" height="80" rx="2" fill="#fff" stroke="#d6dce8"/>`
    + `<g fill="#cfe0f7"><rect x="46" y="118" width="18" height="16" rx="2"/><rect x="100" y="118" width="18" height="16" rx="2"/></g><path d="M55 118v16M46 126h18M109 118v16M100 126h18" stroke="#fff" stroke-width="1.6"/>`
    + `<rect x="71" y="142" width="22" height="42" rx="2" fill="#c2410c"/><circle cx="88" cy="164" r="1.9" fill="#ffc928"/>`
    + `<path d="M69 139h26" fill="none" stroke="#f59e0b" stroke-width="4.5" stroke-dasharray="0 5.2" stroke-linecap="round"/>`
    + `<path d="M108 184l-3-12h15l-3 12z" fill="#c2410c"/><path d="M112.5 172c-7-8-3-15 0-17 3 2 7 9 0 17z" fill="#138808"/><path d="M112.5 172c-9-3-11-9-10-12 4 0 9 4 10 12zM112.5 172c9-3 11-9 10-12-4 0-9 4-10 12z" fill="#2a9a3a"/>`
    + `<circle cx="184" cy="73" r="7.5" fill="${HAIR}"/>`
    + `${limb(165, 152, 164, 177, "#f1e4c8", 8)}${limb(179, 152, 180, 177, "#f1e4c8", 8)}${foot(163, 181)}${foot(181, 181)}`
    + `<path d="M156 98q16-7 32 0l5 57h-42z" fill="#0c8a96"/>${limb(158, 99, 186, 139, "#f26f21", 6)}`
    + `${limb(158, 103, 151, 133, SKIN, 6)}${hand(150, 136, 4)}${limb(186, 102, 196, 81, SKIN, 6)}`
    + `<g transform="rotate(24 199 66)"><circle cx="199" cy="49" r="9" fill="none" stroke="#e0a100" stroke-width="5"/><path d="M199 58v28M199 77h7M199 85h5.5" fill="none" stroke="#e0a100" stroke-width="5" stroke-linecap="round"/></g>`
    + hand(197, 78)
    + head(172, 80, 15)
    + sparkle(214, 40, 0.8) + sparkle(178, 38, 0.55) + sparkle(222, 74, 0.5, "#f26f21"),
  ),
  // 6 · Starting a business: her boutique, and the licence in a frame
  scene(
    `<rect x="44" y="80" width="108" height="104" fill="#fff" stroke="#d6dce8"/>`
    + `<rect x="50" y="86" width="96" height="22" fill="#c3ccdc"/><path d="M50 92h96M50 98h96M50 104h96" stroke="#aab6ca" stroke-width="1.4"/>`
    + `<rect x="50" y="108" width="96" height="50" fill="#fff7ef"/>${limb(50, 130, 146, 130, "#e5d7c8", 2.4)}`
    + `<rect x="56" y="114" width="10" height="15" rx="1.5" fill="#c8325a"/><rect x="70" y="116" width="12" height="13" rx="1.5" fill="#0c8a96"/><rect x="86" y="112" width="9" height="17" rx="1.5" fill="#ffc928"/><rect x="100" y="115" width="14" height="14" rx="1.5" fill="#7a3fb0"/><rect x="119" y="113" width="10" height="16" rx="1.5" fill="#138808"/><rect x="133" y="116" width="8" height="13" rx="1.5" fill="#f26f21"/>`
    + `<path d="M58 152c2-12 18-12 20 0zM84 152c2-14 22-14 24 0zM114 152c2-12 18-12 20 0z" fill="#f26f21" opacity=".75"/>`
    + `<rect x="50" y="158" width="96" height="26" fill="#ffe3cc"/>`
    + `<path d="M38 62h120v18H38z" fill="#f26f21"/><path d="M58 62h20v18H58zM98 62h20v18H98zM138 62h20v18h-20z" fill="#fff"/><path d="M38 79q5 9 10 0t10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0z" fill="#f26f21"/>`
    + `<rect x="40" y="41" width="116" height="20" rx="3" fill="#12306b"/><text x="98" y="55" text-anchor="middle" font-size="9.5" font-weight="800" fill="#fff" letter-spacing=".5">RIYA'S BOUTIQUE</text>`
    + `<circle cx="200" cy="75" r="7.5" fill="${HAIR}"/>`
    + `${limb(181, 154, 180, 177, "#f1e4c8", 8)}${limb(195, 154, 196, 177, "#f1e4c8", 8)}${foot(179, 181)}${foot(197, 181)}`
    + `<path d="M172 100q16-7 32 0l5 57h-42z" fill="#7a3fb0"/>${limb(174, 101, 200, 138, "#ffc928", 6)}`
    + `${curve("M203 105q13 13 3 24", SKIN, 6)}${limb(174, 105, 170, 124, SKIN, 6)}`
    + `<rect x="156" y="116" width="27" height="21" rx="2" fill="#fff" stroke="#e0a100" stroke-width="2.6"/>${curve("M163.5 126.5l4 4 8-8", "#138808", 2.6)}${hand(171, 126, 4)}`
    + head(188, 82, 15)
    + sparkle(214, 50, 0.7),
  ),
  // 7 · Protecting the family: one umbrella over mother and child
  scene(
    `${curve("M36 58l-4 10M48 84l-4 10M30 112l-4 10M204 62l-4 10M214 92l-4 10M198 120l-4 10", "#8fb6e0", 2.6)}`
    + `<path d="M56 98Q120 20 184 98q-8-7-16 0-8-7-16 0-8-7-16 0-8-7-16 0-8-7-16 0-8-7-16 0-8-7-16 0-8-7-16 0z" fill="#12306b"/>`
    + `<path d="M120 59.5 104 98q8-7 16 0 8-7 16 0z" fill="#f26f21"/><path d="M120 59.5 72 98q8-7 16 0zM120 59.5 152 98q8-7 16 0z" fill="#2456b8"/>`
    + `${limb(120, 59, 120, 50, "#0b1f4a", 3)}${curve("M120 98v62q0 8-7 8t-7-6", "#0b1f4a", 3.5)}`
    + `<path d="M196 30l12 4.5v8.5c0 7.5-5.2 12-12 15-6.8-3-12-7.5-12-15v-8.5z" fill="#13703a"/>${curve("M190.5 43.5l4 4 7-7", "#fff", 2.4)}`
    // Riya
    + `<circle cx="89" cy="105" r="6.5" fill="${HAIR}"/>`
    + `${foot(94, 184, "#c2410c", 5.5)}${foot(106, 184, "#c2410c", 5.5)}<path d="M85 126q15-6 30 0l8 57h-46z" fill="#13703a"/>${limb(78, 177, 122, 177, "#ffc928", 4)}`
    + `${limb(87, 131, 83, 157, SKIN, 6)}${hand(83, 160, 4)}${limb(112, 131, 117, 140, SKIN, 6)}${hand(119, 141, 4.2)}`
    + head(100, 111, 14)
    // child
    + `${limb(141, 172, 141, 180, SKIN, 5)}${limb(151, 172, 151, 180, SKIN, 5)}${foot(140, 183, "#12306b", 5)}${foot(152, 183, "#12306b", 5)}`
    + `<path d="M136 148q10-4 20 0l3 18h-26z" fill="#f26f21"/><path d="M134 165h26l-1 9h-24z" fill="#12306b"/>`
    + `${limb(137, 151, 130, 165, SKIN, 4.5)}${limb(155, 151, 161, 164, SKIN, 4.5)}`
    + head(146, 136, 11),
  ),
  // 8 · Retirement: grey hair, a walking stick, and the life certificate done on her phone
  scene(
    `<rect x="156" y="146" width="48" height="8" rx="2" fill="#c2410c"/><path d="M160 154h40v30h-40z" fill="#f26f21"/><rect x="170" y="161" width="20" height="15" rx="1" fill="none" stroke="#ffe3cc" stroke-width="2"/>`
    + `<path d="M180 146c-13-9-13-24-3-32 4 6 5 10 3 14 4-9 13-11 17-9-2 12-8 20-17 27z" fill="#138808"/><path d="M180 146c-10-2-16-10-16-16 7 0 13 6 16 16z" fill="#2a9a3a"/><circle cx="177" cy="111" r="2.6" fill="#c8325a"/>`
    + `<circle cx="88" cy="79" r="7.5" fill="${GREY}"/>`
    + `${foot(94, 184, "#c2410c", 5.5)}${foot(108, 184, "#c2410c", 5.5)}<path d="M84 102q16-7 32 0l9 81h-50z" fill="#7a3fb0"/>${limb(76, 177, 124, 177, "#ffc928", 4)}`
    + `<path d="M82 104q18-9 36 0l4 25q-22 10-44 0z" fill="#f2a65a"/>`
    + `${curve("M73 117q-7-3-7 4", "#7a4a21", 4)}${limb(73, 117, 69, 184, "#7a4a21", 4)}${limb(85, 109, 74, 119, SKIN, 6)}${hand(73, 120, 4.2)}`
    + `${limb(115, 109, 127, 124, SKIN, 6)}<rect x="124" y="101" width="18" height="31" rx="3.5" fill="#0f1f3d"/><rect x="126.5" y="105" width="13" height="22" rx="1.5" fill="#e7f5ea"/><circle cx="133" cy="111.5" r="3" fill="${SKIN}"/>${curve("M129.3 119.5l2.5 2.5 4.8-4.8", "#13703a", 1.9)}${hand(128, 126, 4.2)}`
    + head(100, 85, 15, GREY) + glasses(100, 85, 15)
    + sparkle(150, 92, 0.6) + sparkle(62, 60, 0.6, "#f26f21"),
  ),
  // 9 · Legacy: the family tree, three generations
  scene(
    `<path d="M112 186c4-22 4-44 0-68h16c-4 24-4 46 0 68z" fill="#8a5a2b"/>${curve("M120 146 94 124M120 138l26-22M120 128v-22", "#8a5a2b", 6)}`
    + `<circle cx="120" cy="64" r="40" fill="#3e9e48"/><circle cx="82" cy="92" r="30" fill="#4fae55"/><circle cx="158" cy="92" r="30" fill="#4fae55"/><circle cx="120" cy="104" r="26" fill="#6cc070"/><circle cx="104" cy="58" r="20" fill="#6cc070" opacity=".6"/>`
    + `<g fill="#fff"><circle cx="120" cy="56" r="15"/><circle cx="82" cy="94" r="14"/><circle cx="158" cy="94" r="14"/><circle cx="120" cy="108" r="12.5"/></g>`
    + `<circle cx="111.5" cy="51" r="4" fill="${GREY}"/>` + head(120, 57, 10, GREY) + glasses(120, 57, 10)
    + head(82, 95, 9.5) + `<circle cx="166" cy="89" r="3.8" fill="${HAIR}"/>` + head(158, 95, 9.5)
    + `<circle cx="113.5" cy="106" r="3" fill="${HAIR}"/><circle cx="126.5" cy="106" r="3" fill="${HAIR}"/>` + head(120, 109, 8.5)
    + heart(196, 140, 0.55) + heart(46, 150, 0.45, "#f26f21") + heart(202, 68, 0.4)
    + `<path d="M60 184c2-6 4-6 6 0M170 184c2-7 4-7 6 0M184 184c1.5-5 3-5 4.5 0" fill="none" stroke="#2a9a3a" stroke-width="2.2" stroke-linecap="round"/>`,
  ),
];

// Riya's face on the moving marker, one look per life stage (journey.js switches data-age)
const av = (k, body) => `<g class="av av-${k}">${body}</g>`;
const avatar = `<svg viewBox="0 0 48 48" focusable="false">`
  + av("child", `<circle cx="11.5" cy="24" r="5.5" fill="${HAIR}"/><circle cx="36.5" cy="24" r="5.5" fill="${HAIR}"/><circle cx="10" cy="18.5" r="2.8" fill="#f26f21"/><circle cx="38" cy="18.5" r="2.8" fill="#f26f21"/>${head(24, 28, 13)}`)
  + av("grad", `${head(24, 29, 13)}<path d="M5 17l19-8.5L43 17l-19 8.5z" fill="#0b1f4a"/><path d="M13.5 19.5v6c6 3.2 15 3.2 21 0v-6l-10.5 4.5z" fill="#0b1f4a"/>${limb(43, 17, 43, 27, "#ffc928", 1.6)}<circle cx="43" cy="28.5" r="2.2" fill="#ffc928"/>`)
  + av("adult", `<circle cx="35.5" cy="18" r="6.5" fill="${HAIR}"/>${head(24, 27, 13.5)}`)
  + av("bride", `<circle cx="35.5" cy="18" r="6.5" fill="${HAIR}"/><path d="M31 12.5a7 7 0 0 0 1 11" fill="none" stroke="#fff" stroke-width="2.4" stroke-dasharray="0 3.6" stroke-linecap="round"/>${head(24, 27, 13.5)}<circle cx="24" cy="21.5" r="1.6" fill="#c8325a"/>`)
  + av("senior", `<circle cx="35.5" cy="18" r="6.5" fill="${GREY}"/>${head(24, 27, 13.5, GREY)}${glasses(24, 27, 13.5)}`)
  + `</svg>`;

// Finale: Riya's complete file, 29 papers and a green tick
const folder = `<svg viewBox="0 0 240 200" focusable="false">`
  + `<g class="jr-cf"><rect x="22" y="40" width="8" height="8" rx="1.5" fill="#ff9933" transform="rotate(20 26 44)"/><circle cx="210" cy="36" r="4.5" fill="#86e29a"/><rect x="200" y="96" width="9" height="5" rx="2" fill="#ffc928" transform="rotate(-25 204 98)"/><circle cx="34" cy="124" r="3.5" fill="#9ec3ff"/><rect x="118" y="6" width="8" height="5" rx="2" fill="#86e29a" transform="rotate(35 122 8)"/><circle cx="66" cy="18" r="3" fill="#ffc928"/><circle cx="182" cy="14" r="3" fill="#ff9933"/></g>`
  + `<path d="M36 64a8 8 0 0 1 8-8h46l12 12h94a8 8 0 0 1 8 8v100a8 8 0 0 1-8 8H44a8 8 0 0 1-8-8z" fill="#d18e1f"/>`
  + `<g class="jr-sheet"><g transform="rotate(-8 112 100)"><rect x="56" y="36" width="110" height="122" rx="5" fill="#fff"/><rect x="68" y="50" width="42" height="7" rx="3.5" fill="#f26f21"/><path d="M68 68h84M68 79h84M68 90h60" stroke="#dde3ee" stroke-width="4" stroke-linecap="round"/></g></g>`
  + `<g class="jr-sheet"><g transform="rotate(5 126 100)"><rect x="72" y="32" width="110" height="122" rx="5" fill="#fff"/><rect x="84" y="46" width="42" height="7" rx="3.5" fill="#138808"/><path d="M84 64h84M84 75h84M84 86h60" stroke="#dde3ee" stroke-width="4" stroke-linecap="round"/></g></g>`
  + `<g class="jr-sheet"><rect x="66" y="40" width="110" height="122" rx="5" fill="#fff"/><rect x="78" y="54" width="42" height="7" rx="3.5" fill="#12306b"/><path d="M78 72h84M78 83h84M78 94h60" stroke="#dde3ee" stroke-width="4" stroke-linecap="round"/></g>`
  + `<path d="M30 100a8 8 0 0 1 8-8h164a8 8 0 0 1 8 8l-6 78a8 8 0 0 1-8 7H44a8 8 0 0 1-8-7z" fill="#f6c56b"/>`
  + `<rect x="68" y="120" width="104" height="38" rx="7" fill="#fff8e6"/><text x="120" y="137" text-anchor="middle" font-size="14" font-weight="800" fill="#12306b" letter-spacing="2">RIYA</text><text x="120" y="151" text-anchor="middle" font-size="10" font-weight="700" fill="#8a5a00">29 of 29 documents</text>`
  + `<g class="jr-tick"><circle cx="196" cy="166" r="24" fill="#13703a" stroke="#0b1f4a" stroke-width="4"/><path d="M185 166l7 7 14-14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>`
  + `</svg>`;

// Stage icons (24×24 strokes, same style as the site's sprite)
const ICONS = {
  bag: '<path d="M6 10a6 6 0 0 1 12 0v9a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z"/><path d="M9.5 4.6a2.5 2.5 0 0 1 5 0M9 14h6v4H9z"/>',
  cap: '<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v4.5c3.5 3 8.5 3 12 0V11M22 9v5"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 13h18M12 12v2"/>',
  rings: '<circle cx="9" cy="15" r="5.5"/><circle cx="15" cy="15" r="5.5"/><path d="m10 6 1-2h2l1 2-2 2.5z"/>',
  home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5.5h4V20"/>',
  store: '<path d="M3 9l1.5-5h15L21 9M3 9v11h18V9M3 9h18M9 20v-6h6v6"/>',
  umbrella: '<path d="M3 12a9 9 0 0 1 18 0z"/><path d="M12 12v6.5a2.5 2.5 0 0 1-5 0"/>',
  glasses: '<circle cx="6.5" cy="14" r="3.5"/><circle cx="17.5" cy="14" r="3.5"/><path d="M10 14h4M3 14l1.5-6M21 14l-1.5-6"/>',
  tree: '<path d="M12 21v-6"/><path d="M12 15c-4.4 0-7-2.6-7-6a4 4 0 0 1 3-3.9 4.5 4.5 0 0 1 8 0A4 4 0 0 1 19 9c0 3.4-2.6 6-7 6z"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M8 13l2.5 2.5L16 10"/>',
};
const icon = (k) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;

export { scenes, avatar, folder, icon };
