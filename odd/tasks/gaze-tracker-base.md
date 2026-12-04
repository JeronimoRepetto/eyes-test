# Feature: gaze-tracker-base

## Objective

Show on screen, inside the browser, where the user's eyes are looking, using only a regular webcam.

## Problem

A webcam gives no gaze direction directly. We need face/iris landmarks (MediaPipe Face Landmarker), a per-user calibration that maps iris features to screen coordinates, and smoothing so the marker is usable.

## Why

Test project to learn and validate webcam-based gaze estimation in the browser.

## Scope

- In: browser-only app (Vite + TypeScript), MediaPipe Face Landmarker (`@mediapipe/tasks-vision`), iris feature extraction, debug overlay, later calibration + regression + smoothing + gaze dot.
- Out: OS-wide overlay, backend, multi-face, persistence of calibration between sessions (for now).

## Constraints

- Accuracy expectation: zone-level (a few cm), not pixel-level.
- Domain logic (features, calibration, regression, smoothing) stays pure and unit-tested; MediaPipe and `getUserMedia` stay behind adapters (hexagonal, screaming structure).
- Package manager: pnpm. Artifacts in English.

## Delivery strategy

`ask-on-risk` (default). Forecast for T1+T2: ~350-450 authored lines.

## Tasks

- [x] **T1** — Scaffold: Vite + TypeScript (strict) + Vitest, screaming folder structure, `.gitignore`, README with run instructions. Route: delegated (writer trigger: 2+ non-trivial files).
- [x] **T2** — Webcam + Face Landmarker pipeline: camera adapter, MediaPipe adapter, pure iris-feature extraction (unit-tested), debug overlay showing mirrored video + iris points + raw feature values. Route: delegated (same writer).
- [ ] **T3** — Calibration (9 points) + regression (iris features → screen x/y) + smoothing + gaze dot. Route: TBD. Next step, not part of "base".

## Acceptance criteria (T1+T2)

- `pnpm dev` serves the app; after camera permission, the mirrored video shows with both iris centers marked.
- `pnpm test` passes (feature extraction tests).
- `pnpm build` and typecheck pass.

## Checks

- `pnpm test`, `pnpm build` (includes typecheck), manual run in browser (user).

## Progress / evidence

- Branch `feat/gaze-tracker-base` rebased onto empty root commit `55a1733` on `main` (remote was empty; needed a PR base). Hashes below are post-rebase.
- RDD: off (global) → no native review; `gentle-ai review assess` per commit for verification tier.
- T1 (scaffold) — commit `60b6e1e` `chore: scaffold vite typescript app with vitest`. Toolchain: typescript 7.0.2 (native `tsc` works for `--noEmit`), vite 8.4.1, vitest 5.1.2, pnpm 11.1.1, Node 24.11.1.
  - `pnpm install`: Done, +38 packages.
  - `pnpm test`: "No test files found, exiting with code 0" (`passWithNoTests` until T2 adds tests).
  - `pnpm build`: `tsc --noEmit && vite build` OK, built in 55ms.
  - Runtime harness: N/A for T1 (static placeholder page only).
- T2 (pipeline) — commit `feat(gaze): track iris landmarks from webcam with debug overlay` `7e8df22`. Added `@mediapipe/tasks-vision` 1.3.0.
  - RED: `pnpm test` with a throwing stub → "Tests 7 failed (7)" (Error: not implemented).
  - GREEN: `pnpm test` → "Test Files 1 passed (1), Tests 7 passed (7)".
  - `pnpm build`: `tsc --noEmit && vite build` OK, 11 modules, built in 54ms. Typecheck probe with a deliberate TS2322 error failed as expected (TS 7 `tsc` really typechecks).
  - Landmark indices verified against MediaPipe `FaceLandmarksConnections` (tasks/python/vision/face_landmarker.py): RIGHT_EYE 33…133 with lids 159/145, RIGHT_IRIS ring 469-472 (+center 468); LEFT_EYE 362…263 with lids 386/374, LEFT_IRIS ring 474-477 (+center 473). Sides are the subject's anatomy.
  - Size: ~610 authored lines (excluding lockfile), above the ~400 heuristic; kept as one work unit (domain + tests + adapters + overlay are one runnable behavior).
  - Runtime harness: webcam not testable by the writer; manual `pnpm dev` run by the user is pending.

- Parent spot check: `pnpm test` 7/7 passed, `pnpm build` OK. `gentle-ai review assess` risk=high (RDD off) → independent verifier: no blockers.
  - should-fix: `src/main.ts:51` rAF loop dies if `detect` throws (no try/catch, no reschedule).
  - should-fix: `src/main.ts:67-82` webcam stream never stopped on later failures (model load / `play()`); `play()` errors not wrapped in `CameraError`.
  - nits: no CPU fallback for GPU delegate; extraction failure reason hidden as "No face"; `NotReadableError` mapped to unknown; tests derive fixtures from production indices; no head-roll test.
  - Status: pending user decision (not yet in scope).

## Next step

User runs `pnpm dev` and confirms the mirrored video shows both iris centers; then plan T3 (calibration + regression + smoothing + gaze dot).
