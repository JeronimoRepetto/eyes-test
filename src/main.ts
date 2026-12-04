import { CameraError, startWebcam } from "./camera/webcam";
import { createMediaPipeFaceLandmarkSource } from "./face-tracking/mediapipe-face-landmarker";
import { extractIrisFeatures } from "./gaze/extract-iris-features";
import type { FaceLandmarkSource } from "./gaze/face-landmark-source";
import { DebugOverlay } from "./ui/debug-overlay";

const FPS_SMOOTHING = 0.9;

function requireElement<T extends HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing element: ${selector}`);
  return element;
}

const statusElement = requireElement<HTMLParagraphElement>("#status");
const video = requireElement<HTMLVideoElement>("#video");
const canvas = requireElement<HTMLCanvasElement>("#overlay");
const panel = requireElement<HTMLPreElement>("#features");

function setStatus(text: string): void {
  statusElement.textContent = text;
}

function cameraErrorMessage(error: CameraError): string {
  switch (error.reason) {
    case "denied":
      return "Camera access was denied. Allow the camera in your browser settings and reload.";
    case "not-found":
      return "No camera was found. Connect a webcam and reload.";
    case "unsupported":
      return "This browser does not support camera access (a secure context is required).";
    case "unknown":
      return "The camera could not be started.";
  }
}

function runLoop(source: FaceLandmarkSource<HTMLVideoElement>, overlay: DebugOverlay): void {
  let lastVideoTime = -1;
  let lastFrameAt = performance.now();
  let fps = 0;

  const tick = () => {
    // Only process new video frames; MediaPipe VIDEO mode needs increasing timestamps.
    if (video.currentTime !== lastVideoTime) {
      lastVideoTime = video.currentTime;
      const now = performance.now();
      const instantFps = 1000 / Math.max(now - lastFrameAt, 1);
      fps = fps === 0 ? instantFps : fps * FPS_SMOOTHING + instantFps * (1 - FPS_SMOOTHING);
      lastFrameAt = now;

      const landmarks = source.detect(video, now);
      const result = landmarks ? extractIrisFeatures(landmarks) : null;
      const features = result?.ok ? result.features : null;
      overlay.render(features, fps);
      setStatus(features ? "Tracking" : "No face detected - look at the camera");
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

async function main(): Promise<void> {
  const overlay = new DebugOverlay(video, canvas, panel);

  setStatus("Starting camera...");
  try {
    await startWebcam(video);
  } catch (error) {
    setStatus(error instanceof CameraError ? cameraErrorMessage(error) : "The camera could not be started.");
    console.error(error);
    return;
  }

  setStatus("Loading face model...");
  let source: FaceLandmarkSource<HTMLVideoElement>;
  try {
    source = await createMediaPipeFaceLandmarkSource();
  } catch (error) {
    setStatus("The face model could not be loaded. Check your connection and reload.");
    console.error(error);
    return;
  }

  window.addEventListener("beforeunload", () => source.close());
  runLoop(source, overlay);
}

void main();
