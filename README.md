# SubTeach status: <!--live status--> **🟩 All systems operational**

Uptime checks for [SubTeach](https://mysubteach.com), published at [status.mysubteach.com](https://status.mysubteach.com).

[Upptime](https://upptime.js.org) checks the website and the app every 5 minutes from GitHub Actions. It records each result in `history/` and opens an issue when a check fails. The page in `page/` reads that history and those issues, and the Status page workflow publishes it whenever `page/` changes.

## Scheduling maintenance

Open a new issue from the **Scheduled maintenance** template, set the times and the affected checks, and submit it. The status page shows it until it ends, and outages of the checks you list aren't counted during the window. Close the issue to cancel it or end it early. The page only shows maintenance opened by members of the SubTeach-LLC org or collaborators on this repo, so an issue from anyone else never appears there.

## What's here

- `.upptimerc.yml`: what Upptime checks. Keep each slug in step with `DESCRIPTIONS` in `page/js/config.js`.
- `page/`: the status page, a static site with no build step.
  - `index.html`: the markup, plus the search and share tags in its head.
  - `css/`: the styles. `tokens.css` holds the brand colors and fonts; the rest go by page area.
  - `js/`: ES modules. `main.js` loads the data and renders the page, `data.js` reads Upptime's history and issues, `sample.js` makes up the preview data, and the rest build each section.
  - `assets/`: the logo, the favicons and `og-image.png`, the 1280×640 picture shown when someone shares the link.
  - `robots.txt` and `sitemap.xml`: point search engines at the one page.
- `tests/`: tests for the page's logic, one file per module in `page/js/`. `seo.test.js` checks the canonical URL is the same in `index.html`, `sitemap.xml` and `robots.txt`, and `security.test.js` checks the content security policy.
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

## Search

The page is meant to be indexed. Its canonical address is https://status.mysubteach.com/, and the status banner and the maintenance, history and incident sections carry `data-nosnippet` so Google never quotes a status that has since changed; snippets come from the description instead. The share image shows no live status for the same reason, since Slack and other apps cache it.

## Security

The page has no server, sign-in, cookies or forms, so the risk is text from GitHub issues ending up as markup. Everything from GitHub goes through `escapeHtml`, and issue links must point at `https://github.com/`. As a second layer, `index.html` sets a Content-Security-Policy in a meta tag (GitHub Pages can't send headers): scripts run only from the page's own files, and data comes only from GitHub. A new data source or font host needs adding to that policy, or the browser will block it; `security.test.js` fails if `data.js` fetches from a host the policy doesn't list.

Built on [Upptime](https://github.com/upptime/upptime) ([MIT](./LICENSE)).
