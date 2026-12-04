/**
 * MediaPipe Face Landmarker indices (478-point mesh with iris refinement).
 *
 * Sides follow the subject's anatomy, as MediaPipe's FaceLandmarksConnections
 * (FACE_LANDMARKS_RIGHT_EYE / LEFT_EYE / RIGHT_IRIS / LEFT_IRIS) do. In a
 * non-mirrored camera frame the subject's right eye appears on the image-left side.
 *
 * Corners are named by image side so both eyes' ratioX grow in the same image
 * direction:
 * - right eye: 33 = outer (lateral) corner, image-left; 133 = inner corner, image-right
 * - left eye: 362 = inner corner, image-left; 263 = outer (lateral) corner, image-right
 * Lids use the mid upper/lower points: 159/145 (right eye), 386/374 (left eye).
 * Iris: center first, then the 4-point ring (469-472 right, 474-477 left).
 */
export const FACE_LANDMARK_COUNT_WITH_IRIS = 478;

export interface EyeLandmarkIndices {
  readonly imageLeftCorner: number;
  readonly imageRightCorner: number;
  readonly upperLid: number;
  readonly lowerLid: number;
  readonly iris: readonly [number, number, number, number, number];
}

export const RIGHT_EYE: EyeLandmarkIndices = {
  imageLeftCorner: 33,
  imageRightCorner: 133,
  upperLid: 159,
  lowerLid: 145,
  iris: [468, 469, 470, 471, 472],
};

export const LEFT_EYE: EyeLandmarkIndices = {
  imageLeftCorner: 362,
  imageRightCorner: 263,
  upperLid: 386,
  lowerLid: 374,
  iris: [473, 474, 475, 476, 477],
};
