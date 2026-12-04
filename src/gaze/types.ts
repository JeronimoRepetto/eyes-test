/** A point in normalized image space (x, y in [0, 1], origin top-left). */
export interface Point2D {
  readonly x: number;
  readonly y: number;
}

/**
 * Minimal landmark shape the domain needs. Coordinates are normalized to the
 * source image (not mirrored). Structurally compatible with MediaPipe's
 * NormalizedLandmark, without depending on it.
 */
export interface Landmark {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Iris position of one eye, absolute and relative to the eye opening. */
export interface EyeFeatures {
  /** Iris center (average of the iris landmarks) in normalized image space. */
  readonly irisCenter: Point2D;
  /** Image-left eye corner (as seen by the camera, before mirroring). */
  readonly imageLeftCorner: Point2D;
  /** Image-right eye corner (as seen by the camera, before mirroring). */
  readonly imageRightCorner: Point2D;
  readonly upperLid: Point2D;
  readonly lowerLid: Point2D;
  /**
   * Iris position projected on the corner-to-corner axis:
   * 0 = at the image-left corner, 1 = at the image-right corner.
   */
  readonly ratioX: number;
  /**
   * Iris position projected on the upper-to-lower lid axis:
   * 0 = at the upper lid, 1 = at the lower lid.
   */
  readonly ratioY: number;
}

/** Features of both eyes. Sides follow the subject's anatomy. */
export interface IrisFeatures {
  readonly rightEye: EyeFeatures;
  readonly leftEye: EyeFeatures;
  /** [rightEye.ratioX, rightEye.ratioY, leftEye.ratioX, leftEye.ratioY] */
  readonly vector: readonly [number, number, number, number];
}

export type IrisExtractionFailure =
  | "not-enough-landmarks"
  | "invalid-coordinates"
  | "degenerate-eye";

export type IrisExtractionResult =
  | { readonly ok: true; readonly features: IrisFeatures }
  | { readonly ok: false; readonly reason: IrisExtractionFailure };
