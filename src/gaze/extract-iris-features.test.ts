import { describe, expect, it } from "vitest";
import { extractIrisFeatures } from "./extract-iris-features";
import { FACE_LANDMARK_COUNT_WITH_IRIS, LEFT_EYE, RIGHT_EYE } from "./landmark-indices";
import type { IrisExtractionResult, IrisFeatures, Landmark, Point2D } from "./types";

interface EyeLayout {
  readonly imageLeftCorner: Point2D;
  readonly imageRightCorner: Point2D;
  readonly upperLid: Point2D;
  readonly lowerLid: Point2D;
}

// Subject's right eye appears on the image-left side of a non-mirrored frame.
const RIGHT_EYE_LAYOUT: EyeLayout = {
  imageLeftCorner: { x: 0.3, y: 0.5 },
  imageRightCorner: { x: 0.4, y: 0.5 },
  upperLid: { x: 0.35, y: 0.48 },
  lowerLid: { x: 0.35, y: 0.52 },
};

const LEFT_EYE_LAYOUT: EyeLayout = {
  imageLeftCorner: { x: 0.6, y: 0.5 },
  imageRightCorner: { x: 0.7, y: 0.5 },
  upperLid: { x: 0.65, y: 0.48 },
  lowerLid: { x: 0.65, y: 0.52 },
};

function buildFace(rightIris: Point2D, leftIris: Point2D): Landmark[] {
  const landmarks: Landmark[] = Array.from({ length: FACE_LANDMARK_COUNT_WITH_IRIS }, () => ({
    x: 0,
    y: 0,
    z: 0,
  }));
  const place = (index: number, point: Point2D) => {
    landmarks[index] = { x: point.x, y: point.y, z: 0 };
  };
  const placeEye = (indices: typeof RIGHT_EYE, layout: EyeLayout, iris: Point2D) => {
    place(indices.imageLeftCorner, layout.imageLeftCorner);
    place(indices.imageRightCorner, layout.imageRightCorner);
    place(indices.upperLid, layout.upperLid);
    place(indices.lowerLid, layout.lowerLid);
    // Iris ring around the given center plus the center itself; their average is the center.
    const r = 0.005;
    place(indices.iris[0], iris);
    place(indices.iris[1], { x: iris.x + r, y: iris.y });
    place(indices.iris[2], { x: iris.x, y: iris.y - r });
    place(indices.iris[3], { x: iris.x - r, y: iris.y });
    place(indices.iris[4], { x: iris.x, y: iris.y + r });
  };
  placeEye(RIGHT_EYE, RIGHT_EYE_LAYOUT, rightIris);
  placeEye(LEFT_EYE, LEFT_EYE_LAYOUT, leftIris);
  return landmarks;
}

function expectFeatures(result: IrisExtractionResult): IrisFeatures {
  if (!result.ok) throw new Error(`expected features, got failure: ${result.reason}`);
  return result.features;
}

describe("extractIrisFeatures", () => {
  it("returns ~0.5 ratios when both irises are centered in the eye opening", () => {
    const features = expectFeatures(
      extractIrisFeatures(buildFace({ x: 0.35, y: 0.5 }, { x: 0.65, y: 0.5 })),
    );

    expect(features.rightEye.ratioX).toBeCloseTo(0.5, 5);
    expect(features.rightEye.ratioY).toBeCloseTo(0.5, 5);
    expect(features.leftEye.ratioX).toBeCloseTo(0.5, 5);
    expect(features.leftEye.ratioY).toBeCloseTo(0.5, 5);
    expect(features.rightEye.irisCenter.x).toBeCloseTo(0.35, 5);
    expect(features.leftEye.irisCenter.x).toBeCloseTo(0.65, 5);
  });

  it("returns ~0 when the iris sits on the image-left corner and upper lid", () => {
    const features = expectFeatures(
      extractIrisFeatures(buildFace({ x: 0.3, y: 0.48 }, { x: 0.6, y: 0.48 })),
    );

    expect(features.rightEye.ratioX).toBeCloseTo(0, 5);
    expect(features.rightEye.ratioY).toBeCloseTo(0, 5);
    expect(features.leftEye.ratioX).toBeCloseTo(0, 5);
    expect(features.leftEye.ratioY).toBeCloseTo(0, 5);
  });

  it("returns ~1 when the iris sits on the image-right corner and lower lid", () => {
    const features = expectFeatures(
      extractIrisFeatures(buildFace({ x: 0.4, y: 0.52 }, { x: 0.7, y: 0.52 })),
    );

    expect(features.rightEye.ratioX).toBeCloseTo(1, 5);
    expect(features.rightEye.ratioY).toBeCloseTo(1, 5);
    expect(features.leftEye.ratioX).toBeCloseTo(1, 5);
    expect(features.leftEye.ratioY).toBeCloseTo(1, 5);
  });

  it("exposes a combined vector ordered as right x, right y, left x, left y", () => {
    const features = expectFeatures(
      extractIrisFeatures(buildFace({ x: 0.3, y: 0.5 }, { x: 0.7, y: 0.48 })),
    );

    const [rightX, rightY, leftX, leftY] = features.vector;
    expect(rightX).toBeCloseTo(0, 5);
    expect(rightY).toBeCloseTo(0.5, 5);
    expect(leftX).toBeCloseTo(1, 5);
    expect(leftY).toBeCloseTo(0, 5);
  });

  it("rejects landmark arrays without iris landmarks", () => {
    const withoutIris = buildFace({ x: 0.35, y: 0.5 }, { x: 0.65, y: 0.5 }).slice(0, 468);

    expect(extractIrisFeatures(withoutIris)).toEqual({ ok: false, reason: "not-enough-landmarks" });
    expect(extractIrisFeatures([])).toEqual({ ok: false, reason: "not-enough-landmarks" });
  });

  it("rejects non-finite coordinates", () => {
    const face = buildFace({ x: 0.35, y: 0.5 }, { x: 0.65, y: 0.5 });
    face[LEFT_EYE.iris[0]] = { x: Number.NaN, y: 0.5, z: 0 };

    expect(extractIrisFeatures(face)).toEqual({ ok: false, reason: "invalid-coordinates" });
  });

  it("rejects an eye whose corners or lids collapse to one point", () => {
    const face = buildFace({ x: 0.35, y: 0.5 }, { x: 0.65, y: 0.5 });
    face[RIGHT_EYE.upperLid] = face[RIGHT_EYE.lowerLid]!;

    expect(extractIrisFeatures(face)).toEqual({ ok: false, reason: "degenerate-eye" });
  });
});
