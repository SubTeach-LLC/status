# SubTeach status: <!--live status--> **🟩 All systems operational**

Uptime checks for [SubTeach](https://mysubteach.com), published at [status.mysubteach.com](https://status.mysubteach.com).

[Upptime](https://upptime.js.org) checks the website and the app every 5 minutes from GitHub Actions. It records each result in `history/` and opens an issue when a check fails. The page in `page/` reads that history and those issues, and the Status page workflow publishes it whenever `page/` changes.

## Scheduling maintenance

Open a new issue from the **Scheduled maintenance** template, set the times and the affected checks, and submit it. The status page shows it until it ends, and outages of the checks you list aren't counted during the window. Close the issue to cancel it or end it early.

## What's here

- `.upptimerc.yml`: what Upptime checks. Keep each slug in step with `DESCRIPTIONS` in `page/index.html`.
- `page/`: the status page.
- `.github/workflows/status-page.yml`: publishes `page/` to GitHub Pages.
- Upptime's own files: the other workflows, `history/`, `api/`, `graphs/` and `.gitattributes`. Upptime rewrites them, so don't edit them by hand.

Built on [Upptime](https://github.com/upptime/upptime) ([MIT](./LICENSE)).
