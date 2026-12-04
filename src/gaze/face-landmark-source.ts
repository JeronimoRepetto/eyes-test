import type { Landmark } from "./types";

/**
 * Port: anything that can turn a video frame into face landmarks.
 * The app depends on this, never on a concrete tracking library.
 */
export interface FaceLandmarkSource<TFrame> {
  /**
   * Detects the landmarks of a single face in the given video frame.
   * The frame type is chosen by the adapter (e.g. HTMLVideoElement), keeping the domain DOM-free.
   * Returns null when no face is found.
   * @param timestampMs monotonically increasing timestamp in milliseconds
   */
  detect(frame: TFrame, timestampMs: number): readonly Landmark[] | null;
  close(): void;
}
