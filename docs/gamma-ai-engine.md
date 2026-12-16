# Gamma AI Advanced Engine Integration (`backend`)

Stacked on `deck-visuals/phase-4-visual-repair` (PR #3).

## Overview
Adds engine selection support (`core` vs `gamma` / `advanced`), 10-slide cap enforcement, engine-aware chapter caching, extended timeout handling, Postgres metadata persistence, and cross-origin Gamma slide PNG proxying in the Express backend.

## Changes
- **`src/routes/teacher.routes.ts`**:
  - Validates optional `engine` field on `POST /api/teacher/deck/generate` (`core`, `gamma`, `advanced`).
- **`src/controllers/teacher.controller.ts`**:
  - Normalizes `engine` (`gamma` / `advanced` -> `'gamma'`, otherwise `'core'`).
  - Caps `numSlides` at `GAMMA_MAX_SLIDES = 10` whenever `requestedEngine === 'gamma'`, while preserving base slide calculation (`topics.length * 5 + 1`) for `core`.
  - Updates chapter cache lookup (`LIMIT 5`) to match only rows where `(cachedDeck.meta?.engine || 'core') === requestedEngine` so requesting Gamma never serves a cached Core deck (and vice versa).
  - Extends axios timeout to `Math.max(AI_SERVICE_TIMEOUT, parseInt(process.env.GAMMA_SERVICE_TIMEOUT || '180000', 10))` for Gamma requests and logs `engine` in analytics events.
- **`src/services/deck-lesson.service.ts`**:
  - Extends `LessonMetadata` with `engine`, `gammaId`, `gammaUrl`, `gammaEmbedUrl`, `exportUrl`, and `gammaSlideImages`, plus `gammaImageUrl` on `LessonSlide`.
  - Preserves these fields inside `normalizeLessonDeck` / `normalizeSlide` without modifying Core slide persistence in `visual_config`.
- **`src/services/ai.service.ts` & `src/routes/ai.routes.ts`**:
  - Adds per-request `timeout` option on `AIRequest` / `aiGenerateBinary` so `/api/ai/pptx` uses a `>= 180000ms` timeout when exporting Gamma decks.
  - Adds `GET /api/ai/gamma-assets/:gammaId/:filename` proxying rendered PNG slide assets from `${AI_SERVICE_URL}/api/deck/gamma-assets/:gammaId/:filename` with `Cross-Origin-Resource-Policy: cross-origin` so `<img src>` tags from the frontend work alongside `helmet()`.
- **`src/controllers/teacher.controller.test.ts`**:
  - Added tests verifying `engine=advanced` caps `numSlides` at `10`, skips Core cached decks, sets `180000ms` timeout, and preserves `engine=core` defaults.

## Verification
```bash
npx tsc --noEmit
npm test -- src/controllers/teacher.controller.test.ts src/services/ai.service.test.ts src/controllers/export.controller.test.ts
```
- `npx tsc --noEmit`: passed with exit code `0`.
- Targeted Jest run: **3 suites passed, 19 tests passed**.
- Live proxy check: `GET http://localhost:3001/api/ai/gamma-assets/g_p3qnhzssc7y7e3w/slide_01.png` returned `200 image/png` (`901189` bytes).
- Note: full `npm test` ran 4 suites and hit 1 pre-existing failure in `src/services/deck-lesson.service.test.ts` (`visual: null` diff).
