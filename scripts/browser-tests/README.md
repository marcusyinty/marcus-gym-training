# Browser tests

They use the built site the way a person does: headless Google Chrome in phone sizes, real touches, real downloads. Rules and calculations are checked next to the code instead (`npm test`).

```
npm run test:browser                  everything, 2 to 4 minutes
npm run test:browser -- rest body     only tests with one of these words in their file or name
```

It builds the site into the system's temp folder, serves it from there, and prints one line per test. The exit code is 1 if any test failed. An error or warning in the browser's console also fails a test.

**Needs:** Node 22 or newer and Google Chrome. No npm package: `chrome.mjs` talks to Chrome with what Node has built in.

| Setting (environment variable) | Meaning |
|---|---|
| `CHROME_PATH` | Chrome, when it is not in its usual place |
| `BASE_URL` | Test a site that is already there, like `https://marcus-gym-training.vercel.app/`. Nothing is built, and `offline` is left out. Every test has a browser profile of its own, so it never sees anyone's real data. |

## What is checked

| File in `tests/` | What it covers |
|---|---|
| `days` | Swiping and the rack, day and week numbers, dark and light, language and unit |
| `exercise` | Filling in from last time, when to add weight, bar, ruler, keypad, reps, logging, undo, correcting, the video |
| `rest` | The timer with a clock of its own: start, +15 seconds, skip, put away, the alert at the end |
| `weeks` | A finished day and week, the report, its image, a new week, past weeks, clearing sets |
| `details` | Details with the strength chart, notes, swapping an exercise |
| `body` | Body weight, waist, hips and height, the chart, editing and deleting |
| `data` | Backup and restore, bad files, the old saved formats, two tabs, a full or blocked storage |
| `layers` | The back button, Escape, keyboard focus, swiping a sheet away |
| `taps` | Double taps and shaky fingers never clear, delete or log anything by accident |
| `offline` | Opening without signal, and switching to a newer version |
| `sizes` | Every screen at 10 sizes in English and 中文: nothing cut off, covered or under the camera, buttons at least 44 px, text at least 12 px, fields at least 16 px |

`sizes` also saves a picture of every screen in `review-shots/` (not in git). Look at them after a change to the design.

All test data is made up, see `fixtures/`. `old-saved-text.json` was saved by the app of October 2, 2026 with invented sets. `clip.webm` is a test picture that stands in for the exercise videos, which are never fetched.
