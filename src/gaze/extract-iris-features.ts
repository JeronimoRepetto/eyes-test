import {
  FACE_LANDMARK_COUNT_WITH_IRIS,
  LEFT_EYE,
  RIGHT_EYE,
  type EyeLandmarkIndices,
} from "./landmark-indices";
import type {
  EyeFeatures,
  IrisExtractionFailure,
  IrisExtractionResult,
  Landmark,
  Point2D,
} from "./types";

/** Squared axis length below which an eye is treated as collapsed (normalized units). */
const MIN_AXIS_LENGTH_SQUARED = 1e-10;

class ExtractionError extends Error {
  constructor(readonly reason: IrisExtractionFailure) {
    super(reason);
  }
}

/**
 * Computes iris features for both eyes from a 478-point face mesh.
 * Pure: no DOM, no MediaPipe. Invalid input yields an explicit failure result.
 */
export function extractIrisFeatures(landmarks: readonly Landmark[]): IrisExtractionResult {
  if (landmarks.length < FACE_LANDMARK_COUNT_WITH_IRIS) {
    return { ok: false, reason: "not-enough-landmarks" };
  }
  try {
    const rightEye = extractEye(landmarks, RIGHT_EYE);
    const leftEye = extractEye(landmarks, LEFT_EYE);
    return {
      ok: true,
      features: {
        rightEye,
        leftEye,
        vector: [rightEye.ratioX, rightEye.ratioY, leftEye.ratioX, leftEye.ratioY],
      },
    };
  } catch (error) {
    if (error instanceof ExtractionError) return { ok: false, reason: error.reason };
    throw error;
  }
}

function extractEye(landmarks: readonly Landmark[], indices: EyeLandmarkIndices): EyeFeatures {
  const point = (index: number): Point2D => {
    const landmark = landmarks[index];
    if (!landmark || !Number.isFinite(landmark.x) || !Number.isFinite(landmark.y)) {
      throw new ExtractionError("invalid-coordinates");
    }
    return { x: landmark.x, y: landmark.y };
  };

  const irisCenter = average(indices.iris.map(point));
  const imageLeftCorner = point(indices.imageLeftCorner);
  const imageRightCorner = point(indices.imageRightCorner);
  const upperLid = point(indices.upperLid);
  const lowerLid = point(indices.lowerLid);

  return {
    irisCenter,
    imageLeftCorner,
    imageRightCorner,
    upperLid,
    lowerLid,
    ratioX: projectOnAxis(irisCenter, imageLeftCorner, imageRightCorner),
    ratioY: projectOnAxis(irisCenter, upperLid, lowerLid),
  };
}

function average(points: readonly Point2D[]): Point2D {
  const sum = points.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / points.length, y: sum.y / points.length };
}

/**
 * Scalar projection of `point` on the segment start→end, as a fraction of its length
 * (0 at start, 1 at end). Projecting instead of using raw x/y keeps the ratio
 * stable under head roll. Not clamped: values slightly outside [0, 1] are informative.
 */
function projectOnAxis(point: Point2D, start: Point2D, end: Point2D): number {
  const axisX = end.x - start.x;
  const axisY = end.y - start.y;
  const lengthSquared = axisX * axisX + axisY * axisY;
  if (lengthSquared < MIN_AXIS_LENGTH_SQUARED) throw new ExtractionError("degenerate-eye");
  return ((point.x - start.x) * axisX + (point.y - start.y) * axisY) / lengthSquared;
}
