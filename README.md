# Dunmore Pike (concept)

A concept website and case intake for a fictional injury law firm in San Antonio. Every picture is a 3D render made for this project.

**Live:** https://workwithpratul-collab.github.io/dunmore-pike/

```
npm install
npm run dev            # see it while you work
npm run check          # rules, types, unit tests, build, project check, security
npm run test:browser   # real browser, desktop and phone
```

Pushing to `main` runs every check, then publishes.

- `index.html` and the folders beside it are the pages. `src/layout/` holds the shared header and footer.
- `src/domain/` is facts and rules (urgency, what to keep, fees). No page access, always tested.
- `src/ui/` draws and moves things. `src/data/` holds words and the browser's own store.
- The path to a client: `check/` (five questions), `desk/` (who to call first, and why). Both share one list in the browser.
- `docs/HANDOVER.md` lists what a real firm has to supply.
