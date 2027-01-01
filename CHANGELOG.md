# Changelog

## 1.4.4 - 2027-01-01

### Fixes
- **`animations: false`** stops everything that moves in the card: its transitions too, and what still moved outside the illustrated header. Its states and its buttons stay.

### Performance
- The JavaScript files of the release are minified: they are about a quarter smaller, so dashboards download and read them faster. Nothing else changes.

## 1.4.3 - 2026-12-27

### Fixes
- With the classic header (`illustration: false`), a page scrolled to its end no longer moves up when the card is drawn again.
- When a value changes, the card is updated in place instead of being written again: hover, focus, scroll and animations are kept.

## 1.4.2 - 2026-12-27

### Performance
- The card is no longer written again when an update changes nothing it shows, such as a sensor's last decimals.

## 1.4.1 - 2026-12-26

### Fixes
- The dashboard no longer jumps back up when the card is drawn again.

## 1.4.0 - 2026-12-24

### Features

- The header shows the laundry room of the other ha-* cards behind the board, with its tiled wall and floor.

## 1.3.0 - 2026-12-24

### Features

- The header shows the board of the day's chores: a box for each, ticked once done, red when overdue, framed in red with
  overdue chores and in green once everything is done. It was a small board in a laundry room.

### Fixes

- The picture fades where the text begins, so that a long title or status stays readable over it.

## 1.2.0 - 2026-12-22

### Features
- The illustrated header is redrawn as a laundry room: the broom and its bucket, the washing machine, the basket, a shelf, and a board whose boxes are ticked as the day's chores are done.
- Overdue chores put a red sign on the board and the basket overflows; while chores are left the broom sweeps, and stars twinkle once all are done, as before.
- The picture fades in right of the text, whatever the length of the title and the width of the card.

## 1.1.0 - 2026-12-22

### Features
- Pocket money: a jar of coins per child with the balance (a number helper), the savings goal, what is missing, the next allowance and the day the goal is reached. A tap on a jar shows the balance's curve and its movements, with *Add* and *Withdraw*. New person options `money`, `goal`, `goal_amount`, `goal_icon`, `allowance`, `allowance_day`; card options `show_money`, `money_buttons`.
- Chores that pay: with `point_value`, a chore ticked off in the card adds its points as money to its person's balance, and ticking it back takes them back.
- Weekly allowance: an automation blueprint adds it to the balance on the chosen day.
- Mini card: a line per child with a small jar, the goal's progress and the balance.

## 1.0.7 - 2026-12-13

### Fixes
- Mini card: `illustration: false` now applies to the collapsed view too. Only the expanded view honoured it: the collapsed card kept the illustrated header. It now shows the plain compact header — the progress ring with the count as its badge, the title, the status and the chores left — and the zoom button works as before.

## 1.0.6 - 2026-12-12

### Fixes
- Translations: a card built while its language file was loading, before being attached to the page (masonry view, cached view, cold start of the iOS app), is redrawn once the file is in instead of staying in English. A file that fails to load is fetched again (after 1, 2, 4, 8 then 16 s), and the language picked in Home Assistant is fetched as soon as the card loads, along with the page's.
- Visual editor: option labels and choices are translated again once the language's file is in.
- Person filters: an outline on a see-through face instead of a filled pill, the one picked outlined in the accent colour (ha-* charter), same height; overdue / today boxes and the points tiles with a 10 px radius.

## 1.0.5 - 2026-12-10

### Fixes
- Status pill: placed again whenever the card's width changes, even by a fraction of a pixel. The width was rounded, so a card crossing a CSS breakpoint by a quarter of a pixel kept the old placement, the title cut beside the pill.
- Status pill: a title or a label cut by less than a pixel is now seen — their whole widths are measured from their text (fractional), not from the whole-pixel scroll and client widths.

## 1.0.4 - 2026-11-27

### Fixes
- Tiles have the 10 px corner radius shared by the ha-* cards.

## 1.0.3 - 2026-11-24

### Maintenance
- The card source is split into ES modules: `src/shared/` (entry `src/shared/index.js`), cut at its sections, with the translations in one file per language (`i18n/<lang>.js`). `scripts/bundle.mjs` concatenates them back, in their original order, into the same single file and per-language files as before; the tests evaluate that bundle.

## 1.0.2 - 2026-11-22

### Performance
- Card picker: the previews are back (`preview: true`), and light. Each card's preview is drawn only once it scrolls into view of Home Assistant's card picker, which otherwise builds the preview of every card at once: until then it holds Home Assistant's state (no render, no history request, no animation). On a dashboard or in the card editor the card is drawn as before.

## 1.0.1 - 2026-11-22

### Performance
- Card picker: the cards no longer ask Home Assistant for a live preview (`preview: false` in `window.customCards`). The picker drew every card at once (history requests, animations), which made the list slow to open; it now shows each card's description instead.

## 1.0.0 - 2026-11-22

### Features
- First release: `chores-card` and `chores-mini-card`. The day's chores of each person in one checklist, ticked off with a tap, the overdue ones first, a filter per person, and the kids' points and the reward in reach; an illustrated header; the mini card with a progress ring. Todo lists (Donetick and any `todo` entity), Chore Helper, Grocy chores, and points sensors (KidsChores, ChoreOps, `input_number`).
