// ── Pocket money ─────────────────────────────────────────────────────────────
// A person's balance is an `input_number` (`people[].money`), the only place the money is kept: the card reads it, adds
// to it and takes from it. Its movements are its own history (each change is an amount); what each one was for is a
// logbook entry written with it (`logbook.log`), found again by its time. A weekly allowance is paid by an automation
// (blueprints/automation/ha-chores-card/pocket_money.yaml): the card only says when the next one comes.
import { rcEsc } from "./helpers.js";

const CH_DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
// How far back the movements are read (what the recorder kept of it), and how many are listed.
export const CH_MONEY_DAYS = 30;
export const CH_MONEY_MOVES = 6;
// A logbook entry this close to a change (ms) is what it was for.
const CH_MONEY_NEAR = 10_000;

// How long (ms) a balance just written is trusted over the state still shown, which follows a moment later.
const CH_MONEY_TRUST = 10_000;

// The balances being changed, per connection (every card of the page shares it): entity -> { tail, value, stale, at }.
const chMoneyPending = new WeakMap();

// Changes a balance after the changes before it, each counted from the last value written: two chores ticked off in a
// row both add up, even while the state still shows the balance before them. `getHass`: the card's hass of now; `write` gets the new balance; resolves to
// whether it was written.
export const chMoneyMove = (getHass, entity, delta, write) => {
  const owner = getHass().connection || getHass();
  if (!chMoneyPending.has(owner)) chMoneyPending.set(owner, new Map());
  const all = chMoneyPending.get(owner);
  if (!all.has(entity)) all.set(entity, { tail: Promise.resolve(), stale: [] });
  const q = all.get(entity);
  const done = q.tail.then(async () => {
    const state = getHass().states[entity]?.state;
    const shown = Number(state);
    if (state == null || state === "" || !Number.isFinite(shown)) return false;
    const trusted = q.stale.includes(shown) && Date.now() - q.at < CH_MONEY_TRUST;
    const from = trusted ? q.value : shown;
    const value = chCents(from + delta);
    try {
      await write(value);
    } catch {
      return false;
    }
    q.stale = [...(trusted ? q.stale : []), shown, from].filter((v) => v !== value);
    q.value = value;
    q.at = Date.now();
    return true;
  });
  q.tail = done;
  return done;
};

// Two decimals, without the noise of floating-point sums.
export const chCents = (v) => Math.round((Number(v) + Number.EPSILON) * 100) / 100;

// The amount in a text field: "4,50", "4.50"; null when it is not a positive amount.
export const chAmount = (text) => {
  const s = String(text ?? "").trim().replace(/\s/g, "").replace(",", ".");
  const v = /^\d+(\.\d{1,2})?$/.test(s) ? Number(s) : 0;
  return v > 0 ? v : null;
};

export const chMoneyText = (v, lang, currency, sign = false) => {
  try {
    return new Intl.NumberFormat(lang, { style: "currency", currency: currency || "EUR", signDisplay: sign ? "exceptZero" : "auto" }).format(v);
  } catch {
    return `${sign && v > 0 ? "+" : ""}${Number(v).toFixed(2)}`;
  }
};

// A person's pocket money options: { money, goal, goal_amount, goal_icon, allowance, allowance_day }.
export const chMoneyOf = (o) => ({
  money: typeof o.money === "string" && o.money.startsWith("input_number.") ? o.money : null,
  goal: o.goal || null,
  goalAmount: Number(o.goal_amount) > 0 ? Number(o.goal_amount) : null,
  goalIcon: o.goal_icon || "mdi:gift-outline",
  allowance: Number(o.allowance) > 0 ? Number(o.allowance) : null,
  allowanceDay: Math.max(-1, CH_DAYS.indexOf(String(o.allowance_day ?? "saturday").toLowerCase())),
});

// The day (midnight, ms) of the `n`th allowance after `now`: never today, whose allowance may be in already.
export const chAllowanceDay = (day, n, now) => {
  if (day < 0 || n < 1) return null;
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + ((day - d.getDay() + 7) % 7 || 7) + (n - 1) * 7);
  return d.getTime();
};

// What a balance says: the share of the goal reached, what is missing, the next allowance, and the day the goal is
// reached with the allowance alone (up to two years ahead).
export const chMoneyView = (p, state, now) => {
  const v = Number(state?.state);
  const balance = state && state.state !== "" && Number.isFinite(v) ? chCents(v) : null;
  const missing = p.goalAmount && balance != null ? Math.max(0, chCents(p.goalAmount - balance)) : null;
  const weeks = missing && p.allowance ? Math.ceil(chCents(missing / p.allowance)) : 0;
  return {
    balance,
    missing,
    pct: missing == null ? null : Math.max(0, Math.min(100, Math.floor((balance / p.goalAmount) * 100))),
    next: p.allowance ? chAllowanceDay(p.allowanceDay, 1, now) : null,
    reached: weeks && weeks <= 104 ? chAllowanceDay(p.allowanceDay, weeks, now) : null,
  };
};

// The movements of a balance, the newest first, from its history (`rows`: { s, lu } of history_during_period) and the
// logbook's entries (`log`: { when, message }). Restarts and unavailable states are not movements.
export const chMoves = (rows, log = []) => {
  const out = [];
  let last = null;
  const said = log.filter((l) => l?.message && l.when).map((l) => ({ at: Number(l.when) * 1000 || new Date(l.when).getTime(), text: String(l.message) }));
  for (const r of rows || []) {
    const v = Number(r.s ?? r.state);
    const at = r.lu != null ? r.lu * 1000 : new Date(r.last_updated || r.last_changed).getTime();
    if ((r.s ?? r.state) === "" || !Number.isFinite(v)) continue;
    const delta = last == null ? 0 : chCents(v - last);
    if (delta) {
      const near = said.map((l, i) => ({ i, gap: Math.abs(l.at - at) })).filter((l) => l.gap <= CH_MONEY_NEAR);
      near.sort((a, b) => a.gap - b.gap);
      const text = near.length ? said.splice(near[0].i, 1)[0].text : null;
      out.unshift({ at, delta, balance: chCents(v), text });
    }
    last = v;
  }
  return out;
};

// The balance over time, as steps, in a 400 × 70 box.
export const chMoneyCurve = (rows, now, color) => {
  const pts = (rows || []).map((r) => ({ v: Number(r.s ?? r.state), at: r.lu != null ? r.lu * 1000 : new Date(r.last_updated || r.last_changed).getTime() })).filter((p) => Number.isFinite(p.v));
  if (pts.length < 2) return "";
  const from = pts[0].at;
  const lo = Math.min(...pts.map((p) => p.v));
  const hi = Math.max(...pts.map((p) => p.v));
  const x = (t) => (((t - from) / Math.max(1, now - from)) * 396 + 2).toFixed(1);
  const y = (v) => (62 - ((v - lo) / (hi - lo || 1)) * 54).toFixed(1);
  const d = pts.map((p, i) => (i ? `H${x(p.at)}V${y(p.v)}` : `M${x(p.at)} ${y(p.v)}`)).join("");
  return `<svg class="curve" viewBox="0 0 400 70" preserveAspectRatio="none" aria-hidden="true"><path d="${d}H398" fill="none" stroke="${rcEsc(color)}" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
};

// A glass jar, 84 × 104, filled with coins up to `pct` % (without a goal: half full, empty at zero). The coins fall at
// the same place at each render. `uid` keeps the clip path's id apart from the other jars'.
export const chJar = (pct, color, uid) => {
  const shape = "M20 22h44c0 6 12 7 12 19v45c0 7-5 11-12 11H20C13 97 8 93 8 86V41c0-12 12-13 12-19z";
  const level = 94 - 0.7 * pct;
  let coins = "";
  for (let row = 0, y = 93; pct > 0 && y > level + 2; row++, y -= 5)
    for (let i = 0; i < 7; i++) {
      const wobble = ((row * 7 + i * 13) % 11) / 11 - 0.5;
      const cx = (12 + i * 11 + (row % 2) * 5 + wobble * 3).toFixed(1);
      const cy = y + wobble * 2.4 - (i > 1 && i < 5 && y < level + 9 ? 2.5 : 0);
      coins += `<ellipse cx="${cx}" cy="${(cy + 2).toFixed(1)}" rx="8" ry="3.8" fill="#b97f00"/><ellipse cx="${cx}" cy="${cy.toFixed(1)}" rx="8" ry="3.8" fill="#ffd75e" stroke="#d99a08" stroke-width=".7"/>`;
    }
  const id = `ch-jar-${uid}`;
  return `<svg class="jar" viewBox="0 0 84 104" aria-hidden="true"><defs><clipPath id="${id}"><path d="${shape}"/></clipPath></defs><ellipse cx="42" cy="99" rx="34" ry="4" opacity=".12"/><path d="${shape}" fill="#dcebf8"/><g clip-path="url(#${id})">${pct > 0 ? `<rect x="8" y="${(level + 6).toFixed(1)}" width="68" height="100" fill="#d99a08"/>` : ""}${coins}<path d="M66 30q6 6 6 14v40q0 8-6 11z" fill="#5b7ea3" opacity=".16"/></g><path d="${shape}" fill="none" stroke="#8aa6c1" stroke-width="1.8"/><path d="M15 44v38" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85"/><path d="M16 36q1-4 5-6" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".85"/><rect x="16" y="8" width="52" height="13" rx="4" fill="${rcEsc(color)}"/><path d="M16 17h52q0 4-4 4H20q-4 0-4-4z" opacity=".2"/><path d="M22 10v8M29 10v8M55 10v8M62 10v8" stroke="#fff" opacity=".25"/><rect x="33" y="7" width="18" height="4" rx="2" fill="#15191e" opacity=".75"/></svg>`;
};

// The piggy bank of the illustrated header, in place of the toys.
export const CH_PIGGY =
  '<g transform="translate(62 44)"><ellipse cx="24" cy="36" rx="21" ry="2" opacity=".15"/><path d="M11 28v8h5v-6M31 30v6h5v-9" fill="#e8759a"/><ellipse cx="23" cy="21" rx="19" ry="13.5" fill="#f79ab8"/><path d="M8 14q15-9 30 1" stroke="#ffd0de" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M30 10l3-7 6 7z" fill="#e8759a"/><ellipse cx="42" cy="21" rx="4.5" ry="6" fill="#f27fa3"/><circle cx="42.5" cy="19" r="1" fill="#8a2c4d"/><circle cx="42.5" cy="23" r="1" fill="#8a2c4d"/><circle cx="34" cy="17" r="1.5" fill="#4a1a2c"/><path d="M4 19q-5-1-3-5t4 0" stroke="#e8759a" stroke-width="1.8" fill="none"/><rect x="16" y="7.5" width="11" height="2.2" rx="1.1" fill="#8a2c4d"/><circle cx="21.5" cy="1" r="5.5" fill="#ffd43b" stroke="#d99a08"/><circle cx="21.5" cy="1" r="3" fill="none" stroke="#e8ab1c"/></g>';
