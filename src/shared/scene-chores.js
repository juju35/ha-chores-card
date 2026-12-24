// ---------------------------------------------------------------------------
// The picture of the header: the board of the day's chores
// ---------------------------------------------------------------------------
import { CH_PIGGY } from "./money.js";
import { decorSvg } from "./scene-furniture.js";
import { dotSvg, glowSvg, pathSvg, rectSvg, shadowSvg } from "./scene-kit.js";

const CH_GREEN = "#2e9e44";
const CH_RED = "#e53935";

// The boxes of the board: one per chore, eight at most (then a share of them), those done first, the overdue ones next.
export const boardBoxes = (total, done, late) => {
  const n = Math.min(8, total);
  if (!n) return [];
  const share = (v) => (total > 8 ? Math.round((v / total) * 8) : v);
  const ticked = done === total ? n : Math.min(n - 1, share(done));
  const overdue = Math.min(n - ticked, late ? Math.max(1, share(late)) : 0);
  return Array.from({ length: n }, (_, i) => (i < ticked ? "done" : i < ticked + overdue ? "late" : "left"));
};
const boxSvg = (k, look, x, y) => {
  if (look === "left") return rectSvg(x - 11, y - 11, 22, 22, "none", 6, `stroke="${k("#aab4c1", "#66718c")}" stroke-width="2"`);
  const mark = look === "done" ? pathSvg(`M${x - 5.6} ${y + 0.4}l3.8 3.9l7.4 -7.8`, "none", "#fff", 3) : rectSvg(x - 1.5, y - 6.5, 3, 8, "#fff", 1.5) +
    dotSvg(x, y + 5, 1.8, "#fff");
  const color = look === "done" ? CH_GREEN : CH_RED;
  return (look === "late" ? glowSvg(x, y, 22, color, 0.45) : "") + rectSvg(x - 11, y - 9.6, 22, 22, "#000", 6, 'opacity=".14"') +
    rectSvg(x - 11, y - 11, 22, 22, color, 6) + rectSvg(x - 9.5, y - 9.6, 19, 8, "#ffffff", 4, 'opacity=".2"') + mark;
};

// The header: the board of the day's chores, ticked off as they are done, the broom next to it (sweeping while chores are
// left, `loop` in s), the piggy bank when pocket money is kept, over a quiet laundry room.
export const choresScene = (k, { state, boxes, money, loop }) => {
  const busy = state === "left" || state === "overdue";
  const all = state === "done";
  const room = decorSvg(k, "laundry", -22, undefined, [340, 38, 90, 44]);
  const sweep = busy && loop ? `<animateTransform attributeName="transform" type="rotate" values="-5 250 -10;7 250 -10;-5 250 -10" dur="${loop}s" repeatCount="indefinite"/>` : "";
  const broom = `${shadowSvg(249, 13, k)}<g>${pathSvg("M249 8V56", "none", "#b98250", 3.4)}${pathSvg("M241 55h16l5 24q-13 4 -26 0Z", "#f0c04a")}${rectSvg(240.5, 52, 17, 5, k("#8e6bd6", "#9b7bff"), 1.5)}${pathSvg("M243.500 60l-3 17M249 60v18M254.500 60l3 17", "none", "#c99a35", 1)}${sweep}</g>`;
  const edge = state === "overdue" ? CH_RED : all ? CH_GREEN : k("#8e6bd6", "#9b7bff");
  const rows = boxes.length > 4 ? 2 : 1;
  const board =
    shadowSvg(338, 70, k) + rectSvg(268, 4, 136, 72, k("#ffffff", "#2c3448"), 6, `stroke="${edge}" stroke-width="3"`) +
      dotSvg(302, 3, 3.4, "#e5484d") + dotSvg(370, 3, 3.4, "#2f80ed") +
    (rows > 1 ? pathSvg("M276 40h120", "none", k("#d5dbe5", "#46526b"), 1) : "") +
    (boxes.length ? boxes.map((look, i) => boxSvg(k, look, (rows > 1 ? 289.5 : 336 - (boxes.length - 1) * 15.5) + (i % 4) * 31, rows > 1 ? 24 + Math.floor(i / 4) * 32 : 40)).join("") : pathSvg("M284 26h104M284 40h104M284 54h70", "none", k("#d5dbe5", "#46526b"), 3));
  const star = ([x, y, z], i) => {
    const twinkle = loop ? `<animate attributeName="opacity" values="1;.25;1" dur="${loop}s" begin="${((i * loop) / 3).toFixed(2)}s" repeatCount="indefinite"/>` : "";
    return `<path transform="translate(${x} ${y}) scale(${z})" d="M0 -10l3 7l7 3l-7 3l-3 7l-3 -7l-7 -3l7 -3Z" fill="#ffb91f">${twinkle}</path>`;
  };
  const stars = all ? [[272, 8, 0.8], [402, 70, 1], [408, 54, 0.6]].map(star).join("") : "";
  return (all ? glowSvg(336, 40, 130, CH_GREEN, 0.3, 75) : "") + room + broom + board + (money ? `${shadowSvg(428, 16, k)}<g transform="translate(354 12) scale(.82)">${CH_PIGGY}</g>` : "") +
    stars;
};
