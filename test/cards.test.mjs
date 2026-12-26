import assert from "node:assert/strict";
import { test } from "node:test";
import { day, makeHass, PEOPLE } from "./hass.mjs";
import { fakeNode, load } from "./load.mjs";

const NOW = day(0).getTime() + 15.5 * 3.6e6; // today, 15:30
const ch = load({ now: NOW });
const { cards } = ch;
const json = (v) => JSON.parse(JSON.stringify(v));
const settle = async () => {
  for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r, 0));
};

// A card whose shadow root answers every selector with nodes recording their click listeners; the to-do lists read
// (callWS) before the test looks at it.
const make = async (tag, config, hass = makeHass()) => {
  const card = new cards[tag]();
  card.attachShadow();
  const nodes = {};
  // No <ha-card> yet at each draw: the whole card is written, for the tests to read.
  card.shadowRoot.querySelector = (s) => (s === "ha-card" ? null : (nodes[s] ||= fakeNode()));
  card._nodes = nodes;
  card.setConfig({ type: `custom:${tag}`, ...config });
  card.hass = hass;
  await settle();
  return card;
};
const CONFIG = { people: PEOPLE };

test("both cards are registered, with their editors and a picker entry", () => {
  for (const tag of ["chores-card", "chores-mini-card"]) {
    assert.ok(ch.customElements.get(tag), tag);
    assert.ok(ch.customElements.get(`${tag}-editor`), `${tag}-editor`);
  }
  assert.deepEqual(json(ch.window.customCards.map((c) => c.type)), ["chores-card", "chores-mini-card"]);
});

test("people: every person by default, each with the to-do list named after them", () => {
  const h = makeHass();
  const p = ch.chPeople(h, {});
  assert.deepEqual(json(p.map((x) => [x.name, x.short, x.todo])), [
    ["Alex", "A", "todo.alex"],
    ["Sam", "S", "todo.sam"],
    ["Kid 1", "K1", "todo.kid_1"],
    ["Kid 2", "K2", "todo.kid_2"],
  ]);
  const k = ch.chPeople(h, CONFIG)[2];
  assert.deepEqual([k.points, k.reward, k.rewardPoints], ["sensor.kid_1_points", "Cinema trip", 60]);
});

test("chores: due today, overdue, undated and done today; not old done ones nor future ones; points from +N", async () => {
  const card = await make("chores-card", CONFIG);
  const m = card._items;
  const names = m.chores.map((x) => x.name);
  assert.deepEqual(json(m.overdue.map((x) => x.name)), ["Tidy toys", "Take out bins"], "the oldest first");
  assert.ok(names.includes("Vacuum living room"), "undated, not done");
  assert.ok(names.includes("Water the plants"), "Chore Helper, due today");
  assert.ok(names.includes("Clean the fridge"), "Grocy, due today");
  assert.ok(!names.includes("Old done thing") && !names.includes("Next week"));
  const bed = m.chores.find((x) => x.name === "Make bed");
  assert.equal(bed.points, 5);
  assert.equal(bed.done, true);
  assert.equal(m.chores.find((x) => x.name === "Clean the fridge").person, "person.sam", "Grocy's assigned user");
  assert.equal(m.state, "overdue");
  assert.deepEqual([m.total, m.done], [10, 2]);
});

test("an undated to-do item completed today counts as done, not as gone", async () => {
  const lists = { "todo.sam": [{ uid: "s2", summary: "Vacuum living room", status: "needs_action" }] };
  const hass = makeHass({ lists });
  const card = await make("chores-card", { people: ["person.sam"] }, hass);
  const total = card._items.total;
  assert.equal(card._items.done, 0);
  // Completed elsewhere (the Donetick app): the list reports it, still without a due date.
  lists["todo.sam"][0].status = "completed";
  card.hass = { ...hass, states: { ...hass.states, "todo.sam": { ...hass.states["todo.sam"], state: "0", last_updated: "2026-01-02T00:00:00Z" } } };
  await settle();
  const vacuum = card._items.chores.find((x) => x.name === "Vacuum living room");
  assert.ok(vacuum?.done, "kept, done");
  assert.deepEqual([card._items.total, card._items.done], [total, 1], "the total stays, one more done");
});

test("chTrack: open undated items are remembered for the day, completed ones only once seen open", () => {
  const today = new Date(2026, 5, 25).getTime();
  const todo = new Map([["todo.a", [{ uid: "1", status: "needs_action" }, { uid: "2", status: "completed" }, { uid: "3", status: "needs_action", due: "2026-06-25" }]]]);
  const t = ch.chTrack(null, todo, today);
  assert.deepEqual(json(t), { day: today, open: ["todo:todo.a:1"], done: [] }, "an item already completed is not known to be done today");
  todo.get("todo.a")[0].status = "completed";
  assert.deepEqual(json(ch.chTrack(t, todo, today).done), ["todo:todo.a:1"]);
  assert.deepEqual(json(ch.chTrack(t, new Map(), today + 864e5)), { day: today + 864e5, open: [], done: [] }, "a new day starts afresh");
});

test("an undated item ticked off from the card stays done once its list reports it", async () => {
  const lists = { "todo.sam": [{ uid: "s2", summary: "Vacuum living room", status: "needs_action" }] };
  const hass = makeHass({ lists });
  const card = await make("chores-card", { people: ["person.sam"] }, hass);
  const total = card._items.total;
  card._toggle(card._items.chores.find((x) => x.name === "Vacuum living room"));
  lists["todo.sam"][0].status = "completed";
  card._asked.clear();
  await card._fetch();
  assert.deepEqual([card._items.total, card._items.done], [total, 1]);
});

test("a person renamed or given a picture is shown so, without scanning the home at each update", async () => {
  const hass = makeHass();
  const card = await make("chores-card", { people: ["person.sam"] }, hass);
  assert.equal(card._items.people[0].name, "Sam");
  const sam = hass.states["person.sam"];
  card.hass = { ...hass, states: { ...hass.states, "person.sam": { ...sam, attributes: { ...sam.attributes, friendly_name: "Samuel", entity_picture: "/api/image/sam.png" } } } };
  assert.equal(card._items.people[0].name, "Samuel");
  assert.equal(card._items.people[0].picture, "/api/image/sam.png");
});

test("an avatar's colour is a colour, nothing else", () => {
  const h = makeHass();
  const p = (color) => ch.chPeople(h, { people: [{ person: "person.sam", color }] })[0].color;
  assert.equal(p("#ff8800"), "#ff8800");
  assert.equal(p("rgb(10, 20, 30)"), "rgb(10, 20, 30)");
  assert.equal(p("hsl(200 50% 40%)"), "hsl(200 50% 40%)");
  assert.equal(p("var(--accent-color)"), "var(--accent-color)");
  assert.equal(p("red;background-image:url(x)"), "#4263eb", "a CSS rule: the palette's colour");
  assert.equal(p(undefined), "#4263eb");
});

test("full card: the banner, the filters, overdue first, today's checklist and the kids' points", async () => {
  const card = await make("chores-card", CONFIG);
  const html = card.shadowRoot.innerHTML;
  assert.match(html, /class="banner"/);
  assert.match(html, /<span class="bpt">2 overdue<\/span>/);
  assert.match(html, /<div class="subt">2 of 10 done today<\/div>/);
  assert.equal((html.match(/class="fc/g) || []).length, 5, "All and the four people");
  assert.match(html, /<div class="box late"><div class="bh">Overdue<\/div>/);
  assert.match(html, /Take out bins<span class="wh"> · since yesterday<\/span>/);
  assert.match(html, /Tidy toys<span class="wh"> · since \w+day<\/span>/);
  assert.match(html, /<span class="pts">\+10<\/span>/);
  assert.match(html, /<span class="kv">45 pts<\/span><span class="kg">15 to Cinema trip<\/span>/);
  assert.match(html, /<span class="kv">30 pts<\/span><span class="kg">20 to Screen time<\/span>/);
});

test("the filter keeps one person's chores and points", async () => {
  const card = await make("chores-card", CONFIG);
  card._filter = "person.kid_2";
  card._sig = null;
  card._render();
  const m = card._items;
  assert.ok(m.chores.length > m.today.length + m.overdue.length - 1);
  assert.deepEqual(json([...m.overdue, ...m.today].map((x) => x.name)), ["Tidy toys", "Set the table"]);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /Cinema trip/);
});

test("ticking off calls the source's action and shows it done at once", async () => {
  const hass = makeHass();
  const card = await make("chores-card", CONFIG, hass);
  const m = card._items;
  card._toggle(m.chores.find((x) => x.name === "Laundry"));
  card._toggle(m.chores.find((x) => x.name === "Make bed"));
  card._toggle(m.chores.find((x) => x.name === "Water the plants"));
  card._toggle(m.chores.find((x) => x.name === "Clean the fridge"));
  assert.deepEqual(json(hass.calls), [
    ["todo", "update_item", { entity_id: "todo.alex", item: "a2", status: "completed" }],
    ["todo", "update_item", { entity_id: "todo.kid_1", item: "k1", status: "needs_action" }],
    ["chore_helper", "complete", { entity_id: "sensor.water_plants" }],
    ["grocy", "execute_chore", { chore_id: 7 }],
  ]);
  assert.equal(card._items.chores.find((x) => x.name === "Laundry").done, true, "optimistic");
});

test("rows and filters are wired: a click toggles, a filter chip filters", async () => {
  const hass = makeHass();
  const card = await make("chores-card", CONFIG, hass);
  const rows = [{ dataset: { k: card._items.chores.find((x) => x.name === "Laundry").key }, addEventListener(_t, fn) { this.fn = fn; } }];
  const chips = [{ dataset: { p: "person.sam" }, addEventListener(_t, fn) { this.fn = fn; } }];
  const kids = [{ dataset: { id: "sensor.kid_1_points" }, addEventListener(_t, fn) { this.fn = fn; } }];
  const events = [];
  card.dispatchEvent = (e) => events.push(e.detail?.entityId);
  card._bindAfter({ querySelectorAll: (s) => ({ ".row": rows, ".fc": chips, ".kp": kids })[s] || [] });
  rows[0].fn();
  assert.equal(hass.calls.length, 1);
  chips[0].fn();
  assert.equal(card._filter, "person.sam");
  kids[0].fn();
  assert.deepEqual(events, ["sensor.kid_1_points"]);
});

test("all done, and nothing at all", async () => {
  const done = { "todo.alex": [{ uid: "a", summary: "Laundry", status: "completed", due: new Date(NOW).toISOString().slice(0, 10) }] };
  const h = makeHass({ lists: done, entities: {} });
  delete h.states["sensor.grocy_chores"];
  const card = await make("chores-card", { people: ["person.alex"] }, h);
  assert.equal(card._items.state, "done");
  assert.match(card.shadowRoot.innerHTML, /<span class="bpt">All done<\/span>/);
  const empty = await make("chores-card", { people: ["person.alex"] }, { ...makeHass({ lists: {}, entities: {} }), states: { "person.alex": { entity_id: "person.alex", state: "home", attributes: { friendly_name: "Alex" } } } });
  assert.equal(empty._items.state, "empty");
  assert.match(empty.shadowRoot.innerHTML, /No chores today/);
});

test("mini card: the ring with the count, the chips, and the zoom to the full card", async () => {
  const card = await make("chores-mini-card", CONFIG);
  const html = card.shadowRoot.innerHTML;
  assert.match(html, /<ha-card class="lvl-overdue bn">/);
  assert.match(html, /<span class="cnt">2\/10<\/span>/);
  assert.match(html, /6 left today/);
  assert.match(html, /<span class="bpt">2 overdue<\/span>/, "the overdue ones are the pill");
  card._zoomed = true;
  card._sig = null;
  card._render();
  assert.match(card.shadowRoot.innerHTML, /class="box late"/);
});

test("mini card: illustration false is plain collapsed and zoomed, true or omitted keeps the banner", async () => {
  for (const extra of [{}, { illustration: true }]) {
    const c = await make("chores-mini-card", { ...CONFIG, ...extra });
    assert.match(c.shadowRoot.innerHTML, /class="banner/, JSON.stringify(extra));
  }
  const card = await make("chores-mini-card", { ...CONFIG, ...{ illustration: false } });
  const html = card.shadowRoot.innerHTML;
  assert.doesNotMatch(html, /class="banner/, "no banner collapsed");
  assert.match(html, /<div class="mini">/);
  assert.match(html, /<span class="st" title="2 overdue">/);
  assert.match(html, /<div class="badge" title="2 overdue"><svg class="ringb"[\s\S]*<span class="cnt">2\/10<\/span><\/div>/, "the ring and the count as the badge");
  card._zoomed = true;
  card._sig = null;
  card._render();
  assert.doesNotMatch(card.shadowRoot.innerHTML, /class="banner/, "no banner zoomed");
  assert.match(card.shadowRoot.innerHTML, /class="box late"/);
});

test("the dark theme", async () => {
  const card = await make("chores-card", CONFIG, makeHass({ themes: { darkMode: true } }));
  assert.match(card.shadowRoot.innerHTML, /<ha-card class="lvl-overdue dk">/);
  assert.match(card.shadowRoot.innerHTML, /class="banner night"/);
});

test("since: yesterday, a weekday within the week, else a date", () => {
  assert.equal(ch.chSince(day(-1).getTime(), NOW, "en"), null);
  assert.match(ch.chSince(day(-3).getTime(), NOW, "en"), /day$/);
  assert.match(ch.chSince(day(-10).getTime(), NOW, "en"), /\d/);
});

test("plurals: one, two, few and many, by language", () => {
  const t = { en: { x_one: "{n} item", x_many: "{n} items" }, fr: { x_one: "{n} article", x_many: "{n} articles" }, sl: { x_one: "{n} kos", x_two: "{n} kosa", x_few: "{n} kosi", x_many: "{n} kosov" }, sr: { x_one: "{n} ствар", x_few: "{n} ствари", x_many: "{n} ствари" } };
  const k = (lang, n) => ch.rcPluralKey(t, lang, "x", n);
  assert.deepEqual([k("en", 1), k("en", 2), k("en", 0)], ["x_one", "x_many", "x_many"]);
  assert.deepEqual([k("fr", 0), k("fr", 1), k("fr", 2)], ["x_one", "x_one", "x_many"]);
  assert.deepEqual([k("sl", 1), k("sl", 2), k("sl", 3), k("sl", 5)], ["x_one", "x_two", "x_few", "x_many"], "Slovenian dual");
  assert.equal(ch.rcPluralKey({ sl: { x_one: "", x_few: "", x_many: "" } }, "sl", "x", 2), "x_few", "no dual: the few form");
  assert.deepEqual([k("sr", 21), k("sr", 3), k("sr", 11)], ["x_one", "x_few", "x_many"]);
});

test("the points and the counts agree with their number", async () => {
  const card = await make("chores-card", { ...CONFIG, language: "sr" });
  assert.match(card.shadowRoot.innerHTML, /45 поена/);
  const one = await make("chores-card", { people: ["person.sam"], language: "fr" }, makeHass({ lists: { "todo.sam": [{ uid: "s2", summary: "Vacuum", status: "needs_action" }] } }));
  assert.equal(one._status({ state: "left", left: 1, overdue: [] }), "1 restante");
  assert.equal(one._status({ state: "left", left: 3, overdue: [] }), "3 restantes");
  assert.equal(one._tn("pts", 1), "1 pt");
});

test("translations: every language has every English key", () => {
  const en = Object.keys(ch.CH_I18N.en);
  for (const [lang, table] of Object.entries(ch.CH_I18N)) assert.deepEqual(en.filter((k) => !(k in table)), [], lang);
  assert.equal(Object.keys(ch.CH_I18N).length, 22);
});

test("the editor sets its schema and labels again once the language's translations are in", () => {
  // Until its file has loaded, a language reads the English texts (scripts/i18n-split.mjs).
  const tables = [ch.CH_I18N, ch.RC_I18N];
  const saved = tables.map((t) => ({ ...t.fr }));
  for (const t of tables) for (const k of Object.keys(t.fr)) t.fr[k] = t.en[k];
  try {
    const ed = new (ch.customElements.get("chores-card-editor"))();
    const config = { type: "custom:chores-card", language: "fr" };
    const hass = makeHass();
    ed.setConfig(config);
    ed.hass = hass;
    const form = ed._form;
    const [schema, label] = [form.schema, form.computeLabel];
    assert.equal(label({ name: "show_title" }), ch.RC_I18N.en.ed_show_title);
    for (const [i, t] of tables.entries()) Object.assign(t.fr, saved[i]);
    // The redraw the translations loader asks for once the file is in, with the same config.
    ed.setConfig(config);
    assert.notEqual(form.schema, schema);
    assert.notEqual(form.computeLabel, label);
    assert.equal(form.computeLabel({ name: "show_title" }), saved[1].ed_show_title);
    // Nothing changed since: neither is set again.
    const same = form.schema;
    ed.hass = { ...hass };
    assert.equal(form.schema, same);
  } finally {
    for (const [i, t] of tables.entries()) Object.assign(t.fr, saved[i]);
  }
});

test("charter: no filled button — the person filters outlined, the picked one in the accent colour; 10 px tiles", async () => {
  const card = await make("chores-card", {});
  const css = card.shadowRoot.innerHTML.match(/<style>([\s\S]*?)<\/style>/)[1];
  for (const [, sel, body] of css.matchAll(/([^{}]*(?:button|\.fc|\.zoom)[^{}]*)\{([^}]*)\}/g)) {
    // Hover tints, and the frosted buttons on the illustrated banner, keep their face (ha-* charter).
    if (/:hover|\.banner/.test(sel)) continue;
    const bg = body.match(/background(?:-color)?:\s*([^;]+)/);
    if (bg) assert.match(bg[1].trim(), /^(none|transparent)$/, `${sel.trim()} is filled: ${bg[1]}`);
  }
  assert.match(css, /\.fc \{[^}]*border: 1px solid color-mix\(in srgb, var\(--primary-text-color, #212121\) 18%, transparent\)/);
  assert.match(css, /\.fc\.on \{ border-color: color-mix\(in srgb, var\(--ch-accent\) 60%, transparent\)/);
  for (const sel of ["box", "kp"]) assert.match(css, new RegExp(`\\.${sel} \\{[^}]*border-radius: 10px`), sel);
});

test("the editor writes only what differs from the defaults", () => {
  const ed = new (ch.customElements.get("chores-card-editor"))();
  ed.setConfig({ type: "custom:chores-card" });
  ed.hass = makeHass();
  const form = ed.children[0];
  const names = form.schema.flatMap((s) => (s.schema ? s.schema.map((x) => x.name) : [s.name]));
  for (const n of ["todo", "show_done", "show_points", "illustration_theme", "people", "chores", "language"]) assert.ok(names.includes(n), n);
  let out;
  ed.dispatchEvent = (e) => (out = e.detail.config);
  form.listeners["value-changed"]({ detail: { value: { type: "custom:chores-card", show_points: true, todo: ["todo.house"] } } });
  assert.deepEqual(json(out), { type: "custom:chores-card", todo: ["todo.house"] });
});

// ── Pocket money ──
const MONEY = [{ person: "person.kid_1", money: "input_number.kid_1", goal: "Board game", goal_amount: 35, allowance: 4 }];
const moneyHass = (state = "23.5", attributes = { min: 0, max: 100 }) => {
  const h = makeHass();
  h.states["input_number.kid_1"] = { ...h.states["sensor.kid_1_points"], entity_id: "input_number.kid_1", state, attributes };
  return h;
};

test("amounts: comma or point, two decimals at most, never zero, negative or text", () => {
  assert.deepEqual(["4,50", "4.5", " 1 000 ", "0", "-3", "1.234", "abc", ""].map(ch.chAmount), [4.5, 4.5, 1000, null, null, null, null, null]);
  assert.equal(ch.chCents(0.1 + 0.2), 0.3);
});

test("a balance: the share of the goal, what is missing, and the allowance day that reaches it", () => {
  const p = ch.chPeople(moneyHass(), { people: MONEY })[0];
  const tuesday = new Date(2026, 11, 22, 13).getTime();
  const v = ch.chMoneyView(p, { state: "23.5" }, tuesday);
  assert.deepEqual([v.balance, v.missing, v.pct], [23.5, 11.5, 67]);
  assert.equal(new Date(v.next).toDateString(), "Sat Dec 26 2026");
  assert.equal(new Date(v.reached).toDateString(), "Sat Jan 09 2027");
  assert.equal(ch.chMoneyView(p, { state: "34.9" }, tuesday).pct, 99, "not 100 % before the goal");
  assert.deepEqual([ch.chMoneyView(p, { state: "40" }, tuesday).pct, ch.chMoneyView(p, { state: "40" }, tuesday).reached], [100, null]);
  assert.equal(ch.chMoneyView(p, { state: "unavailable" }, tuesday).balance, null);
  // On the allowance day, the next one is a week later.
  assert.equal(new Date(ch.chAllowanceDay(6, 1, new Date(2026, 11, 26, 9).getTime())).toDateString(), "Sat Jan 02 2027");
});

test("movements: the changes of the history, named by the logbook entry written with them, restarts left out", () => {
  const rows = [
    { s: "10", lu: 100 },
    { s: "14", lu: 200 },
    { s: "unavailable", lu: 300 },
    { s: "14", lu: 310 },
    { s: "9.5", lu: 400 },
  ];
  const moves = ch.chMoves(rows, [{ when: 402, message: "Magazine" }, { when: 900, message: "Something else" }]);
  assert.deepEqual(json(moves), [
    { at: 400000, delta: -4.5, balance: 9.5, text: "Magazine" },
    { at: 200000, delta: 4, balance: 14, text: null },
  ]);
});

test("ticking a chore pays its points once, ticking it back takes the money back; never without point_value", async () => {
  const calls = (h) => json(h.calls.filter((c) => c[0] === "input_number").map((c) => c[2].value));
  const h = moneyHass("10");
  const card = await make("chores-card", { people: MONEY, point_value: 0.1 }, h);
  const chore = card._items.chores.find((x) => x.name === "Feed the cat");
  await card._payChore(chore, true);
  await card._payChore(chore, true);
  assert.deepEqual(calls(h), [10.5]);
  assert.ok(h.calls.some((c) => c[0] === "logbook" && c[2].message === "Feed the cat"));
  await card._payChore(chore, false);
  await card._payChore(chore, false);
  assert.deepEqual(calls(h), [10.5, 10]);
  // A chore done elsewhere was not paid by the card: ticked back, nothing is taken.
  await card._payChore(card._items.chores.find((x) => x.name === "Make bed"), false);
  assert.equal(calls(h).length, 2);
  const free = moneyHass("10");
  const plain = await make("chores-card", { people: MONEY }, free);
  await plain._payChore(chore, true);
  assert.deepEqual(calls(free), []);
});

test("chores ticked in a row all pay, one ticked back at once pays nothing, a refused tick neither", async () => {
  const id = "input_number.kid_1";
  const slow = () => {
    const h = moneyHass("10");
    // Home Assistant answers first, the state follows.
    h.callService = async (domain, _service, data) => {
      await new Promise((r) => setTimeout(r, 5));
      if (domain === "input_number")
        setTimeout(() => {
          h.states[id] = { ...h.states[id], state: String(data.value) };
        }, 15);
    };
    return h;
  };
  const later = () => new Promise((r) => setTimeout(r, 40));
  const h = slow();
  const card = await make("chores-card", { people: MONEY, point_value: 0.1 }, h);
  const chore = card._items.chores.find((x) => x.name === "Feed the cat");
  const others = ["b", "c"].map((key) => ({ ...chore, key }));
  await Promise.all([chore, ...others].map((x) => card._payChore(x, true)));
  await later();
  assert.equal(h.states[id].state, "11.5");
  await Promise.all([card._payChore({ ...chore, key: "d" }, true), card._payChore({ ...chore, key: "d" }, false)]);
  await later();
  assert.equal(h.states[id].state, "11.5");
  // Changed elsewhere since: counted from there.
  h.states[id] = { ...h.states[id], state: "20" };
  await card._payChore({ ...chore, key: "e" }, true, Promise.reject(new Error("refused")));
  await card._payChore({ ...chore, key: "f" }, true);
  await later();
  assert.equal(h.states[id].state, "20.5");
});

test("the jars show with a balance only; the movements and their buttons for the person picked", async () => {
  const none = await make("chores-card", CONFIG);
  assert.ok(!none.shadowRoot.innerHTML.includes('class="jar"'));
  const card = await make("chores-card", { people: MONEY }, moneyHass());
  assert.ok(card.shadowRoot.innerHTML.includes('class="jar"'));
  assert.ok(!card.shadowRoot.innerHTML.includes("Movements"));
  card._filter = "person.kid_1";
  card._sig = null;
  card._render();
  await settle();
  assert.match(card.shadowRoot.innerHTML, /Movements[\s\S]*Withdraw/);
  const locked = await make("chores-card", { people: MONEY, money_buttons: false }, moneyHass());
  locked._filter = "person.kid_1";
  locked._sig = null;
  locked._render();
  assert.ok(!locked.shadowRoot.innerHTML.includes("Withdraw"));
  const off = await make("chores-card", { people: MONEY, show_money: false }, moneyHass());
  assert.ok(!off.shadowRoot.innerHTML.includes('class="jar"'));
  const mini = await make("chores-mini-card", { people: MONEY }, moneyHass());
  assert.ok(mini.shadowRoot.innerHTML.includes('class="mline"'));
});

test("the header's board: a box per chore, eight at most, then a share of them", () => {
  const board = (...a) => json(ch.boardBoxes(...a)).join(" ");
  assert.equal(board(0, 0, 0), "");
  assert.equal(board(3, 1, 1), "done late left");
  assert.equal(board(9, 2, 2), "done done late late left left left left");
  assert.equal(board(40, 39, 0), "done done done done done done done left", "never full while a chore is left");
  assert.equal(board(40, 40, 0), Array(8).fill("done").join(" "));
});
