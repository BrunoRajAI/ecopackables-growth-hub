# EcoPackables Growth Hub

Six connected tools: packaging recommender, quote qualifier, EPR law checker, reorder reminder, lead finder with cold email, and AI visibility tracker.

Independent concept built from public information. Not an official EcoPackables site.

- **Run:** `python3 -m http.server`, then open http://localhost:8000. There is no build step.
- **Test:** `node logic.test.mjs`
- **Host:** GitHub Pages, from the root of the main branch.
- **Edit terms:** minimums, lead times, sizes and EPR data are in `data.js`.
- **API keys:** entered in Connect APIs, kept in the browser tab's session storage, sent only to the chosen provider.
