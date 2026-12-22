// ---------------------------------------------------------------------------
// The illustrated header's picture: a laundry room
// ---------------------------------------------------------------------------

const sceneR = (x, y, w, h, fill, r = 0, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${r ? ` rx="${r}"` : ""} ${extra}/>`;
const sceneP = (d, fill, extra = "") => `<path d="${d}" fill="${fill}" ${extra}/>`;
const sceneL = (d, stroke, w = 1, extra = "") =>
  `<path d="${d}" stroke="${stroke}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const sceneO = (x, y, r, fill, extra = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const sceneSeq = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");

// 230 × 80, drawn to the banner's right edge (x 200 to 430): the broom and its bucket, the chores board, the washing
// machine, the laundry basket. `ticks`: how many of the board's 12 boxes are ticked. While chores are left the broom sweeps
// the dust; overdue, the board carries a red sign and the basket overflows; all done, stars twinkle. `money`: the piggy
// bank on the floor. `loop`: one loop of the animations (s), 0 without them.
export const choresRoom = ({ night, state, ticks, money, loop }) => {
  const k = (day, dark) => (night ? dark : day);
  const busy = state === "left" || state === "overdue";
  const late = state === "overdue";
  const wood = k("#c99a68", "#7a5a40");
  const box = (i) => {
    const x = 275 + (i % 4) * 9.5;
    const y = 10 + Math.floor(i / 4) * 8;
    return sceneR(x, y, 7, 6, i < ticks ? "#d9f2de" : k("#ece7f7", "#b9b2d0"), 1) + (i < ticks ? sceneL(`M${x + 1.7} ${y + 3}l1.5 1.5l2.5 -3`, "#2f9e44", 1.2) : "");
  };
  const bottle = ([color, x, h]) => sceneR(x, 20 - h, 8, h, color, 1.5) + sceneR(x + 2, 17 - h, 4, 3, "#fff", 0.6);
  const sweep = loop && busy ? `<animateTransform attributeName="transform" type="rotate" values="-7 254 80;7 254 80;-7 254 80" dur="${loop}s" repeatCount="indefinite"/>` : "";
  const star = ([x, y], i) =>
    `<path transform="translate(${x} ${y})" d="M0 -5q.8 4.2 5 5q-4.2 .8 -5 5q-.8 -4.2 -5 -5q4.2 -.8 5 -5" fill="#ffd257">${loop ? `<animate attributeName="opacity" values="1;.25;1" dur="${loop}s" begin="${((i * loop) / 5).toFixed(2)}s" repeatCount="indefinite"/>` : ""}</path>`;
  const mortar = k("#dcd6ef", "#38325a");
  return `${sceneR(200, 40, 230, 40, k("#fff", "#4a4468"))}${sceneL("M200 48H430M200 56H430M200 64H430M200 72H430", mortar, 0.8)}${sceneL(sceneSeq(20, (i) => `M${203 + i * 12} 41v7m6 0v8m-6 0v8m6 0v8m-6 0v8`), mortar, 0.8)}${sceneR(200, 38, 230, 3, k("#a58be8", "#6d5aa8"))}
    ${sceneR(270, 5, 46, 31, k("#fff", "#cfc9e0"), 2, 'stroke="#8f6bd0" stroke-width="2"')}${sceneSeq(12, box)}
    ${sceneR(330, 20, 92, 3.5, wood, 1)}${[["#ff7a90", 336, 11], ["#3fb8e8", 347, 14], ["#ffc531", 356, 9]].map(bottle).join("")}${sceneR(376, 15, 34, 4.5, "#8f6bf0", 2)}${sceneR(376, 10, 34, 4.5, "#7cc4a4", 2)}${sceneR(376, 5, 34, 4.5, "#ff9d7a", 2)}
    ${sceneP("M268 58h22l-3 22h-16Z", k("#3fa7e0", "#2a6f98"))}<ellipse cx="279" cy="58" rx="11" ry="2.5" fill="#cfeefd"/>${sceneL("M268 58q11 -18 22 0", "#8b98a8", 1.6)}<g fill="#fff" opacity=".9" stroke="#b9dff2" stroke-width=".6"><circle cx="274" cy="55" r="3"/><circle cx="280" cy="53" r="4"/><circle cx="285" cy="56" r="2.6"/></g>
    <g class="broom">${sceneL("M236 20L250 66", "#b9804a", 3)}${sceneP("M243 64l13 -4l5 16q-7 4 -16 4Z", "#ffc531")}${sceneL("M249 67l3 11M254 65l4 11", "#d99a00", 1)}${sweep}</g>
    ${busy ? sceneL("M228 40q-6 4 -4 10M256 42q6 4 5 10", k("#8f6bd0", "#b9a2ea"), 1.9) : ""}
    ${sceneR(334, 46, 38, 34, k("#f4f7f9", "#a2adbc"), 3, 'stroke="#b9c5d1"')}${sceneO(353, 65, 11, "#24384f")}${sceneO(353, 65, 8, "#8fb8d8")}${sceneL("M348 62a6 6 0 0 1 5 -3", "#fff", 1.4, 'opacity=".7"')}${sceneR(338, 49, 14, 4, "#24303d", 1)}${sceneO(366, 51, 1.6, "#8f6bd0")}
    ${sceneP("M386 58q3 -9 9 -5q4 -8 10 -2q6 -5 10 7Z", "#fff")}${sceneP("M400 54q6 -6 14 4h-14Z", "#8fb2f0")}${late ? sceneP("M396 56q6 -14 14 -8t10 -2q4 6 -2 10Z", "#ff9d7a") + sceneP("M386 60q-6 2 -5 12q3 3 7 1l3 -13Z", "#7cc4a4") : ""}
    ${sceneP("M382 58h40l-4 22h-32Z", k("#e3c49a", "#7a6248"))}${sceneL("M383 64h38M385 71h35", k("#c39d6b", "#5b4733"), 1.2)}${late ? sceneP("M388 57q-5 4 -4 12q4 3 7 0l2 -12Z", "#7cc4a4") : ""}
    ${busy && !money ? `<g fill="${k("#a9a0c4", "#8f86b0")}" opacity=".8"><ellipse cx="300" cy="77" rx="4.5" ry="2"/><ellipse cx="314" cy="78" rx="4.5" ry="2"/><ellipse cx="324" cy="76.5" rx="4" ry="1.8"/></g>` : ""}
    ${money ? `<g transform="translate(243 24) scale(.7)">${CH_PIGGY}</g>` : ""}
    ${late ? sceneO(318, 8, 7, "#e5383b", 'stroke="#fff" stroke-width="1.5"') + sceneL("M318 4.4v3.8M318 11.4v.1", "#fff", 2.1) : ""}${state === "done" ? [[262, 46], [324, 30], [378, 44], [416, 34], [302, 48]].map(star).join("") : ""}`;
};

// The picture fades in right of the header's text, whatever its length and the card's width: --sf0 and --sf1 are where
// the fade starts and ends in the picture. `limit`: the share of the picture the text may cover at most.
export const fitScene = (root, text, limit) => {
  const banner = root?.querySelector?.(".banner");
  const box = banner?.querySelector?.(".room")?.getBoundingClientRect?.();
  if (!box?.width || !banner.style?.setProperty) return;
  let end = 0;
  for (const n of banner.querySelectorAll(text)) {
    const range = document.createRange();
    range.selectNodeContents(n);
    end = Math.max(end, Math.min(n.getBoundingClientRect().right, range.getBoundingClientRect().right));
  }
  const from = Math.round(Math.min(Math.max(end - box.left - 4, 0), box.width * limit));
  banner.style.setProperty("--sf0", `${from}px`);
  banner.style.setProperty("--sf1", `${from + Math.round(box.width * 0.15)}px`);
};
