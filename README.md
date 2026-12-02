# SubTeach status: <!--live status--> **🟩 All systems operational**

Uptime checks for [SubTeach](https://mysubteach.com), published at [status.mysubteach.com](https://status.mysubteach.com).

[Upptime](https://upptime.js.org) checks the website and the app every 5 minutes from GitHub Actions. It records each result in `history/` and opens an issue when a check fails. The page in `page/` reads that history and those issues, and the Status page workflow publishes it whenever `page/` changes.

## Scheduling maintenance

Open a new issue from the **Scheduled maintenance** template, set the times and the affected checks, and submit it. The status page shows it until it ends, and outages of the checks you list aren't counted during the window. Close the issue to cancel it or end it early. The page only shows maintenance opened by members of the SubTeach-LLC org or collaborators on this repo, so an issue from anyone else never appears there.

## What's here

- `.upptimerc.yml`: what Upptime checks. Keep each slug in step with `DESCRIPTIONS` in `page/js/config.js`.
- `page/`: the status page, a static site with no build step.
  - `index.html`: the markup.
  - `css/`: the styles. `tokens.css` holds the brand colors and fonts; the rest go by page area.
  - `js/`: ES modules. `main.js` loads the data and renders the page, `data.js` reads Upptime's history and issues, `sample.js` makes up the preview data, and the rest build each section.
  - `assets/`: the logo and favicon.
- `tests/`: tests for the page's logic, one file per module in `page/js/`.
- `.github/workflows/status-page.yml`: publishes `page/` to GitHub Pages.
- `.github/workflows/test.yml`: runs the tests on pushes and pull requests that change the page.
- Upptime's own files: the other workflows, `history/`, `api/`, `graphs/` and `.gitattributes`. Upptime rewrites them, so don't edit them by hand.

## Working on the page

Module scripts don't run from `file://`, so serve the folder:

```bash
python3 -m http.server 8000 -d page
```

Then open http://localhost:8000. Add `?sample` to see made-up data, or `?sample=slow`, `?sample=down`, `?sample=new`, `?sample=maintenance` or `?sample=limited` (GitHub refused the issue requests) for the other states. Format with Prettier (`.prettierrc`) before you commit.

Run the tests with `pnpm test` (or `npm test`). They use Node's built-in test runner, so there's nothing to install; you need Node 22 or later. They run in Pacific time, so expected times read as PST.

Built on [Upptime](https://github.com/upptime/upptime) ([MIT](./LICENSE)).
