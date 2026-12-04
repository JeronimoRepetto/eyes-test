export type CameraErrorReason = "unsupported" | "denied" | "not-found" | "unknown";

export class CameraError extends Error {
  constructor(
    readonly reason: CameraErrorReason,
    cause?: unknown,
  ) {
    super(`Camera unavailable: ${reason}`, { cause });
  }
}

/**
 * Starts the user-facing webcam and plays it in the given <video> element.
 * Resolves once the first frame dimensions are known.
 */
export async function startWebcam(video: HTMLVideoElement): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) throw new CameraError("unsupported");

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    });
  } catch (error) {
    throw new CameraError(toReason(error), error);
  }

  video.srcObject = stream;
  video.muted = true;
  video.playsInline = true;
  await new Promise<void>((resolve) => {
    if (video.readyState >= HTMLMediaElement.HAVE_METADATA) resolve();
    else video.addEventListener("loadedmetadata", () => resolve(), { once: true });
  });
  await video.play();
  return stream;
}

function toReason(error: unknown): CameraErrorReason {
  if (error instanceof DOMException) {
    if (error.name === "NotAllowedError" || error.name === "SecurityError") return "denied";
    if (error.name === "NotFoundError" || error.name === "OverconstrainedError") return "not-found";
  }
  return "unknown";
}
