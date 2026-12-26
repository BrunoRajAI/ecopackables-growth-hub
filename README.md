# EcoPackables Growth Hub

Six connected tools: packaging recommender, quote qualifier, EPR law checker, reorder reminder, lead finder with a cold email and LinkedIn sequence, and AI visibility tracker.

The home page also lists what needs action today and counts results from saved records.

The home page shows six agents, one per tool. They take one made-up customer from lead to repeat order without an API key.

Independent concept built from public information. Not an official EcoPackables site.

- **Run:** `python3 -m http.server`, then open http://localhost:8000. There is no build step.
- **Test:** `node logic.test.mjs`
- **Host:** GitHub Pages, from the `gh-pages` branch. After changing `main`, raise the version everywhere (`sed -i 's/?v=5/?v=6/' index.html *.js`) so browsers load the new files, then publish with `git push origin main:gh-pages`.
- **Edit terms:** minimums, lead times, products, sizes and EPR data are in `data.js`. Agent demos are in `agents.js` and their drawings in `bots.js`.
- **Edit colors:** first lines of `style.css`.
- **Fonts and icons:** Quattrocento Sans (OFL, in `fonts/`), Lucide icons (ISC).
- **API keys:** entered in Connect APIs, kept in the browser tab's session storage, sent only to the chosen provider.
- **Automation:** paste a Make, Zapier or n8n Cloud webhook in Connect APIs. Drafts and the daily list are posted as form fields: `type`, `to`, `company`, `subject`, `body`.
