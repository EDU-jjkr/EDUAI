# Phase 4 — Visual repair passthrough (backend)

Stacked on Phase 1 PR #2 (backend had no Phase 2/3). Merge in phase order.

## What changed
- `src/routes/teacher.routes.ts` — `PATCH /decks/slide-visual` with
  action/query/family validation.
- `src/controllers/teacher.controller.ts` — `repairDeckSlideVisual`:
  loads deck, calls ai-service `POST /api/deck/slides/visual-repair`,
  persists repaired slide via existing structured-deck update path.

## How to test
```bash
npm test
```

## Test results actually run
- **Not run locally** — backend dependencies not installed in the working
  environment. Verify in CI / local dev before merge.
