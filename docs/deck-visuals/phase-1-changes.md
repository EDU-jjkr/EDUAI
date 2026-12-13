# Phase 1 — Persist canonical slide.visual (backend)

First deck-visuals PR in this repo (no Phase 0 backend change). Companion
PRs: ai-service Phase 1 (stacked on its Phase 0 #2) and edu-frontend Phase 1
(stacked on its Phase 0 #3).

## Why
The ai-service now resolves picture assets server-side and returns canonical
`slide.visual.asset {status,url,provider,attribution,...}`. The backend must
not strip it when saving/loading decks, or preview/PPTX lose the asset.

## What changed
- `src/services/deck-lesson.service.ts`
  - `VisualAsset` / `SlideVisual` interfaces; `LessonSlide.visual` + `imageUrl`.
  - `visual` persisted inside existing structured-slide metadata JSON
    (`visual_config.__structuredSlide.visual`) — no DB migration.
  - Normalize path restores `visual` from payload or persisted metadata,
    mirrors `imageQuery`/`imageUrl`, and synthesizes legacy `visualMetadata`
    for photo/illustration slides when absent.
  - Legacy `image_query`/`visual_type` columns continue to be populated.

## How to test
Generate/save a deck with a resolved visual, reload it, confirm
`slides[].visual.asset.url` survives; export PPTX and confirm same image.

## Test results actually run
- Backend Jest/typecheck **not run locally** (dependencies not installed in
  working environment). Change is type-level + normalize/persist passthrough;
  verify in CI.

## Known limitations / follow-ups
- Asset stored as provider URL inside JSON metadata; dedicated columns/storage
  deferred until needed (e.g. AI-generated assets in Phase 5).
