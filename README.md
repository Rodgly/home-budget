# Home budget

A budget, portfolio and mortgage app that runs from a folder. No server, no install, no account, no build step.

**Open it:** double-click `index.html` (Chrome or Edge). It works without internet.
**First time:** press *Choose the folder* and pick this folder, so changes are saved here as well as in the browser.

| Where | What |
| --- | --- |
| `index.html`, `css/`, `js/` | The app. Edit with any editor, then reload. |
| `data/` | Your data. In OneDrive, not in the repo. |
| `Home budget.xlsx`, `Home budget entries.csv` | Copies the app refreshes. Changes made there do not come back. |
| `tools/data.mjs` | Read or change data from the command line. |
| `tools/release.mjs` | Run after changing app files. |
| `tests/` | `node tests/app.test.mjs`, uses made-up data. Needs Playwright and Chrome. |

## Phone and automatic sync

An iPhone cannot run the app from a OneDrive folder, so it needs a web address and a OneDrive sign-in.

1. Host this folder on any static host over https, such as GitHub Pages from the `main` branch. `data/` is not in the repo, so no finances are published.
2. In the [Microsoft Entra admin center](https://entra.microsoft.com), under *App registrations*, choose *New registration*. Name it `Home budget`, account type *Personal Microsoft accounts*.
3. Under *Authentication*, add the platform *Single-page application* with the exact web address, ending in `/`.
4. Put the *Application (client) ID* in `js/config.js` (it is not a secret), run `node tools/release.mjs` and publish.
5. Open the address on the first device and sign in. This creates `OneDrive/Apps/Home budget`, the only folder the sign-in may touch. Press *Use a backup* and pick a backup or `data/devices/start.json`. Then sign in on the other devices, and the budget loads by itself.

Microsoft ends this kind of sign-in after 24 hours. The app renews it by itself when it opens, and asks only if that fails.
