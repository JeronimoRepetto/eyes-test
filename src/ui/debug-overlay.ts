import type { EyeFeatures, IrisFeatures, Point2D } from "../gaze/types";

const IRIS_COLOR = "#00e5ff";
const CORNER_COLOR = "#ffb300";
const LID_COLOR = "#76ff03";

/**
 * Debug view: mirrored video with a canvas on top that marks iris centers,
 * eye corners and lids, plus a text panel with raw feature values and FPS.
 */
export class DebugOverlay {
  private readonly context: CanvasRenderingContext2D;

  constructor(
    private readonly video: HTMLVideoElement,
    private readonly canvas: HTMLCanvasElement,
    private readonly panel: HTMLElement,
  ) {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("2D canvas context unavailable");
    this.context = context;
  }

  render(features: IrisFeatures | null, fps: number): void {
    this.syncCanvasSize();
    const { context, canvas } = this;
    context.clearRect(0, 0, canvas.width, canvas.height);

    if (features) {
      this.drawEye(features.rightEye);
      this.drawEye(features.leftEye);
    }
    this.panel.textContent = formatPanel(features, fps);
  }

  private drawEye(eye: EyeFeatures): void {
    this.drawPoint(eye.imageLeftCorner, CORNER_COLOR, 3);
    this.drawPoint(eye.imageRightCorner, CORNER_COLOR, 3);
    this.drawPoint(eye.upperLid, LID_COLOR, 2);
    this.drawPoint(eye.lowerLid, LID_COLOR, 2);
    this.drawPoint(eye.irisCenter, IRIS_COLOR, 4);
  }

  /** Landmarks are in non-mirrored image space; the canvas is mirrored via CSS like the video. */
  private drawPoint(point: Point2D, color: string, radius: number): void {
    const { context, canvas } = this;
    context.beginPath();
    context.arc(point.x * canvas.width, point.y * canvas.height, radius, 0, Math.PI * 2);
    context.fillStyle = color;
    context.fill();
  }

  private syncCanvasSize(): void {
    const { videoWidth, videoHeight } = this.video;
    if (videoWidth && (this.canvas.width !== videoWidth || this.canvas.height !== videoHeight)) {
      this.canvas.width = videoWidth;
      this.canvas.height = videoHeight;
    }
  }
}

function formatPanel(features: IrisFeatures | null, fps: number): string {
  const lines = [`FPS: ${fps.toFixed(1)}`];
  if (!features) {
    lines.push("No face detected");
    return lines.join("\n");
  }
  const eye = (label: string, e: EyeFeatures) =>
    `${label} eye  ratioX ${e.ratioX.toFixed(3)}  ratioY ${e.ratioY.toFixed(3)}  ` +
    `iris (${e.irisCenter.x.toFixed(3)}, ${e.irisCenter.y.toFixed(3)})`;
  lines.push(eye("Right", features.rightEye), eye("Left ", features.leftEye));
  lines.push(`vector [${features.vector.map((v) => v.toFixed(3)).join(", ")}]`);
  return lines.join("\n");
}
