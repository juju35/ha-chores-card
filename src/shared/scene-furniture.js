// ---------------------------------------------------------------------------
// The furniture of the room, kept quiet behind the subject
// ---------------------------------------------------------------------------
import { fadedIn, muted } from "./scene-kit.js";

// Its drawing: `{day|night}` where the two differ. In full colour here, muted towards the wall by decorSvg(). The same
// rooms are drawn by the other ha-* cards.
export const DECOR_PARTS = {
  laundry: `<g transform="translate(-798 0)">
    <rect x="1016" y="16" width="130" height="3" rx="1" fill="{#a48764|#5e4c3b}"/>
    <rect x="1026" y="2" width="12" height="14" rx="2" fill="{#2459bd|#79a6f6}" opacity="0.8"/>
    <rect x="1044" y="5" width="10" height="11" rx="2" fill="{#1d7f46|#4cc57f}" opacity="0.8"/>
    <rect x="1060" y="4" width="14" height="12" rx="2" fill="{#65b1bf|#376f79}"/>
    <g transform="translate(1021 23) scale(0.62)">
    <g>
    <path d="M10 90h9M61 90h9" stroke="{#8b95a5|#7a849a}" stroke-width="4"/>
    <rect x="4" y="2" width="72" height="87" rx="8" fill="{#e6e5e1|#42495a}" stroke="{#8b95a5|#7a849a}" stroke-width="1.4"/>
    <path d="M5 21H75" stroke="{#8b95a5|#7a849a}"/>
    <path d="M12 12h14" stroke="{#8b95a5|#7a849a}" stroke-width="3" stroke-linecap="round"/>
    <rect x="32" y="8" width="19" height="8" rx="2" fill="#1d2632"/>
    <rect x="35" y="10.8" width="9" height="2.4" rx="1.2" fill="{#8b95a5|#7a849a}"/>
    <circle cx="64" cy="12" r="5" fill="{#d8dadc|#cccfd3}" stroke="{#8b95a5|#7a849a}"/>
    <circle cx="40" cy="55" r="25" fill="{#8b93a1|#798295}"/>
    <circle cx="40" cy="55" r="21" fill="{#d8dadc|#cccfd3}"/>
    <g>
    <circle cx="40" cy="55" r="17" fill="#2f7fcf"/>
    <path d="M14 58q6.5 -4 13 0t13 0 13 0 13 0V80H14Z" fill="#7fd0ff" opacity=".6"/>
    <g>
    <circle cx="33" cy="61" r="5.5" fill="#ff8a65"/>
    <circle cx="46" cy="63" r="4.5" fill="#fff59d"/>
    <circle cx="41" cy="47" r="3.5" fill="#fff" opacity=".6"/>
    <circle cx="31" cy="50" r="3" fill="#80cbc4"/></g>
    <g fill="#fff">
    <circle cx="34" cy="62" r="2"/>
    <circle cx="44" cy="64" r="1.6"/>
    <circle cx="39" cy="60" r="1.4"/></g></g>
    <path d="M28 44a16 16 0 0 1 12 -6" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>
    <rect x="62.5" y="50" width="3" height="10" rx="1.5" fill="{#8b95a5|#7a849a}"/></g></g>
    <g transform="translate(1085 23) scale(0.62)">
    <g>
    <path d="M10 90h9M61 90h9" stroke="{#8b95a5|#7a849a}" stroke-width="4"/>
    <rect x="4" y="2" width="72" height="87" rx="8" fill="{#e6e5e1|#42495a}" stroke="{#8b95a5|#7a849a}" stroke-width="1.4"/>
    <path d="M5 21H75" stroke="{#8b95a5|#7a849a}"/>
    <circle cx="16" cy="12" r="5" fill="{#d8dadc|#cccfd3}" stroke="{#8b95a5|#7a849a}"/>
    <rect x="30" y="8" width="19" height="8" rx="2" fill="#1d2632"/>
    <rect x="33" y="10.8" width="10" height="2.4" rx="1.2" fill="{#8b95a5|#7a849a}"/>
    <path d="M58 12h.1M65 12h.1" stroke="{#8b95a5|#7a849a}" stroke-width="3.6" stroke-linecap="round"/>
    <circle cx="40" cy="55" r="25" fill="{#8b93a1|#798295}"/>
    <circle cx="40" cy="55" r="21" fill="{#d8dadc|#cccfd3}"/>
    <g>
    <circle cx="40" cy="55" r="17" fill="#e07f24"/>
    <g>
    <rect x="28" y="56" width="12" height="7" rx="3.5" fill="#ffccbc" transform="rotate(-18 34 59)"/>
    <rect x="40" y="58" width="11" height="6" rx="3" fill="#fff59d" transform="rotate(14 45 61)"/>
    <rect x="34" y="46" width="10" height="6" rx="3" fill="#80cbc4" transform="rotate(8 39 49)"/></g>
    <g fill="none" stroke="#fff3e0" stroke-width="2.2" stroke-linecap="round">
    <path d="M33 68q-3 -4 0 -8t0 -8"/>
    <path d="M40 68q-3 -4 0 -8t0 -8"/>
    <path d="M47 68q-3 -4 0 -8t0 -8"/></g></g>
    <path d="M28 44a16 16 0 0 1 12 -6" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>
    <rect x="62.5" y="50" width="3" height="10" rx="1.5" fill="{#8b95a5|#7a849a}"/>
    <path d="M28 84h24" stroke="{#8b95a5|#7a849a}" stroke-width="2.4" stroke-linecap="round"/></g></g>
    <path d="M1162 56 H1206 L1200 78 H1168Z" fill="{#a48764|#5e4c3b}" opacity="0.8"/>
    <path d="M1166 60 H1202 M1168 66 H1200 M1170 72 H1198" stroke="{#e4e8ee|#1f232b}" stroke-width="1"/>
    <path d="M1168 56 q6 -8 14 -2 q6 -6 16 0" fill="{#65b1bf|#376f79}"/>
    <path d="M1222 78 L1244 34 L1266 78 M1210 78 L1244 34 L1278 78 M1226 44 H1262" stroke="{#8b95a5|#7a849a}" stroke-width="1.8" fill="none"/>
    <rect x="1230" y="44" width="10" height="16" rx="1" fill="{#6b3fc0|#a98bf0}" opacity="0.6"/>
    <rect x="1244" y="44" width="14" height="12" rx="1" fill="{#9a5a00|#f0a43a}" opacity="0.6"/></g>`,
};

// The furniture of a room, muted, fading in after the text.
export const decorSvg = (k, name) => {
  const parts = DECOR_PARTS[name].replace(/\{([^{}|]*)\|([^{}|]*)\}/g, k("$1", "$2"));
  return fadedIn(muted(k, parts, k(0.34, 0.38)));
};
