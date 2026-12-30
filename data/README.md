Your budget lives here. This folder is not in the repo.

- `devices/*.json`: one file per device, holding the changes made on it. Every device reads them all, and the newest change wins.
- `devices/start.json` and `start.js`: the first import.

Never edit or delete these by hand while the app is open. To change data from outside, use `node tools/data.mjs`.
