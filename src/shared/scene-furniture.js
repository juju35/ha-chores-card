// ---------------------------------------------------------------------------
// The furniture of the room, kept quiet behind the subject
// ---------------------------------------------------------------------------
import { fadedIn, muted, nextId } from "./scene-kit.js";

// The furniture of each place, 230 × 80 (x 200 to 430): `{day|night}` where the two differ. Drawn in full colour here,
// muted towards the wall by decorSvg().
export const DECOR_PARTS = {
  laundry: `<rect x="224" y="40" width="31" height="40" fill="{#edf1f5|#95a0af}" rx="2.5" stroke="#b3bfca"/>
    <rect x="227" y="43" width="11" height="4" fill="#24303d" rx="1"/>
    <circle cx="249" cy="45" r="1.7" fill="#8b98a8"/>
    <circle cx="239.5" cy="63" r="10.5" fill="{#eef2f6|#c4cdd8}" stroke="#9fabb7" stroke-width="1.4"/>
    <circle cx="239.5" cy="63" r="7.5" fill="#24405f"/>
    <path d="M232 64q4 -3 7.5 0t7.5 0a7.5 7.5 0 0 1 -15 0Z" fill="#58c1ff"/>
    <rect x="258" y="40" width="31" height="40" fill="{#edf1f5|#95a0af}" rx="2.5" stroke="#b3bfca"/>
    <rect x="261" y="43" width="11" height="4" fill="#24303d" rx="1"/>
    <circle cx="283" cy="45" r="1.7" fill="#8b98a8"/>
    <circle cx="273.5" cy="63" r="10.5" fill="{#eef2f6|#c4cdd8}" stroke="#9fabb7" stroke-width="1.4"/>
    <circle cx="273.5" cy="63" r="7.5" fill="#24405f"/>
    <path d="M266 64q4 -3 7.5 0t7.5 0a7.5 7.5 0 0 1 -15 0Z" fill="#ffb36b"/>
    <rect x="222" y="22" width="70" height="3" fill="{#c99a68|#7a5a40}" rx="1"/>
    <rect x="228" y="10" width="9" height="12" fill="#3fb8e8" rx="2"/>
    <rect x="230.5" y="7" width="4" height="3" fill="#fff" rx="0.8"/>
    <rect x="240" y="10" width="9" height="12" fill="#ff7a90" rx="2"/>
    <rect x="242.5" y="7" width="4" height="3" fill="#fff" rx="0.8"/>
    <rect x="252" y="10" width="9" height="12" fill="#ffc531" rx="2"/>
    <rect x="254.5" y="7" width="4" height="3" fill="#fff" rx="0.8"/>
    <rect x="268" y="14" width="20" height="8" fill="#8fd0b0" rx="2"/>
    <path d="M296 62h28l-3 18h-22Z" fill="{#c99a68|#7a5a40}"/>
    <path d="M298 68h24M299 74h22" stroke="{#a57a4e|#5b4130}" stroke-width="1" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M298 62q2 -8 9 -5q4 -5 9 0q6 -1 6 5Z" fill="#fff"/>`,
};

// The furniture of a place, muted, fading in after the text (`fade`), with a clearing behind the subject (`clear`:
// x, y and the two radii).
export const decorSvg = (k, name, dx = 0, m = undefined, clear = [344, 36, 82, 38], fade = true) => {
  const parts = DECOR_PARTS[name].replace(/\{([^{}|]*)\|([^{}|]*)\}/g, k("$1", "$2"));
  let g = `<g transform="translate(${dx} 0)">${muted(k, parts, m ?? undefined)}</g>`;
  if (fade) g = fadedIn(g);
  if (!clear) return g;
  const id = nextId();
  const [x, y, rx, ry] = clear;
  return `${g}<radialGradient id="${id}"><stop offset="0" stop-color="${k.wall}" stop-opacity=".95"/><stop offset=".62" stop-color="${k.wall}" stop-opacity=".8"/><stop offset="1" stop-color="${k.wall}" stop-opacity="0"/></radialGradient><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id})"/>`;
};
