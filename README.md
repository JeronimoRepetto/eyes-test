# Eyes Test

Browser-only experiment that estimates where you are looking using a regular webcam.
It runs MediaPipe Face Landmarker in the browser; no video leaves your machine.

Current state: the base pipeline (webcam, face/iris landmarks, debug overlay with raw
iris features). Accuracy is expected to be zone-level (a few cm), not pixel-level.
Calibration and the on-screen gaze marker are coming next (T3).

## Requirements

- Node 24+ and pnpm
- A webcam and a browser with WebGL (Chrome, Edge, Firefox)

## Commands

```bash
pnpm install   # install dependencies
pnpm dev       # start the dev server, then open the printed URL and allow the camera
pnpm test      # run unit tests (Vitest)
pnpm build     # typecheck and build to dist/
```

## Live demo

Deployed to GitHub Pages on every push to `main`:
https://jeronimorepetto.github.io/eyes-test/

The workflow is `.github/workflows/deploy-pages.yml` (test, build, deploy `dist/`).
Pages serves over HTTPS, which the browser requires for camera access.

## Structure

- `src/gaze/` - pure domain: landmark types, MediaPipe mesh indices, iris feature extraction (unit-tested), and the `FaceLandmarkSource` port
- `src/camera/` - webcam adapter (`getUserMedia`)
- `src/face-tracking/` - MediaPipe Face Landmarker adapter implementing the port (wasm and model load from CDN)
- `src/ui/` - debug overlay: mirrored video, iris/corner/lid points, raw feature values and FPS
- `src/main.ts` - composition root
