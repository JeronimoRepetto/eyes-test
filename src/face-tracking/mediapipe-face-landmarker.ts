import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";
import type { FaceLandmarkSource } from "../gaze/face-landmark-source";

// Keep in sync with the installed @mediapipe/tasks-vision version (package.json).
const TASKS_VISION_VERSION = "1.3.0";
const WASM_BASE_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${TASKS_VISION_VERSION}/wasm`;
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

/** Adapter: MediaPipe Face Landmarker behind the FaceLandmarkSource port. */
export async function createMediaPipeFaceLandmarkSource(): Promise<FaceLandmarkSource<HTMLVideoElement>> {
  const fileset = await FilesetResolver.forVisionTasks(WASM_BASE_URL);
  const landmarker = await FaceLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: MODEL_URL, delegate: "GPU" },
    runningMode: "VIDEO",
    numFaces: 1,
  });

  return {
    detect(video, timestampMs) {
      const result = landmarker.detectForVideo(video, timestampMs);
      return result.faceLandmarks[0] ?? null;
    },
    close() {
      landmarker.close();
    },
  };
}
