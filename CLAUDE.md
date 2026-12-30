# Home budget

Plain HTML, CSS and JavaScript. Must open from `file://` by double-click, so: classic `<script>` tags only (no modules, no fetch of local files, no CDN), and everything it needs is in this folder.

- Files share one global scope. Never give two files the same top-level name (a test checks).
- `js/store.js`: data is a flat map `path -> [time, value]`, newest wins. All writes go through `put()` or `patchEntries()`; `null` deletes. Never write to `D`.
- `js/sync.js`: folder copy. Each device writes only its own `data/devices/<id>.json`. Keep it that way: it is what prevents OneDrive conflicts.
- `js/cloud.js`: OneDrive sign-in for phones, same two calls as the folder (`list`, `write`). `js/config.js` holds the client ID. Permission stays `Files.ReadWrite.AppFolder`.
- `js/core.js` sums and formatting, `views.js` budget screens, `portfolio.js`, `mortgage.js`, `dialogs.js` sheets, `actions.js` clicks and forms, `excel.js` exports, `start.js` navigation and start-up.
- `js/split.js`: monthly targets, the debt rule and short-term goals (the Goals view).
- `js/payday.js`: budget months. Entries are stored by the calendar month of their date (`mk`, `ymOf`) and read by budget month (`ents`, `perOf`, `cp`), which may run from payday to payday. Do not mix the two: writes use `ymOf(date)`, screens use `ents`.
- Escape everything from data with `esc()`.
- To change someone's data: `node tools/data.mjs get|set`. Never edit another device's file.
- After changing app files: `node tools/release.mjs`, then `node tests/app.test.mjs`.
- `data/` holds real finances. Never commit it, paste it into issues or use it in tests. Tests use `tests/demo.json`.
- Design: one main number per screen, plain words, one main action, 44px targets, works at 340px. Phone bar: Home, Budget, Add, Portfolio, Mortgage.
