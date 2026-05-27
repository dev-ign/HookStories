import { describe, expect, it } from "vitest";
import { createFrameTimeline } from "./frameTimeline";

const FRAME_COUNT = 1078;
const LEGACY_SCROLL_DISTANCE = 6000;
const LAST_FRAME = FRAME_COUNT - 1;
const LEGACY_STORY_DISTANCE = LEGACY_SCROLL_DISTANCE * 0.84;

describe("createFrameTimeline", () => {
  it("starts at frame zero and advances slowly during the hero exit", () => {
    const timeline = createFrameTimeline(FRAME_COUNT, LEGACY_SCROLL_DISTANCE);

    expect(timeline.frameAtProgress(0)).toBe(0);
    expect(timeline.frameAtProgress(timeline.heroExitEnd)).toBeCloseTo(24);
  });

  it("preserves the legacy pixels-per-frame speed after the hero exit", () => {
    const timeline = createFrameTimeline(FRAME_COUNT, LEGACY_SCROLL_DISTANCE);
    const pixelsBetweenFrames =
      (timeline.progressAtFrame(25) - timeline.progressAtFrame(24)) * timeline.scrollDistance;

    expect(pixelsBetweenFrames).toBeCloseTo(LEGACY_STORY_DISTANCE / LAST_FRAME);
  });

  it("reaches the final frame at the end of the timeline", () => {
    const timeline = createFrameTimeline(FRAME_COUNT, LEGACY_SCROLL_DISTANCE);

    expect(timeline.frameAtProgress(1)).toBe(LAST_FRAME);
    expect(timeline.progressAtFrame(LAST_FRAME)).toBe(1);
  });

  it("clamps progress and frame markers to the available sequence", () => {
    const timeline = createFrameTimeline(FRAME_COUNT, LEGACY_SCROLL_DISTANCE);

    expect(timeline.frameAtProgress(-1)).toBe(0);
    expect(timeline.frameAtProgress(2)).toBe(LAST_FRAME);
    expect(timeline.progressAtFrame(-1)).toBe(0);
    expect(timeline.progressAtFrame(FRAME_COUNT + 50)).toBe(1);
  });

  it("remains finite for a one-frame sequence and a nonpositive scroll distance", () => {
    const timeline = createFrameTimeline(1, 0);

    expect(timeline.frameAtProgress(-1)).toBe(0);
    expect(timeline.frameAtProgress(1)).toBe(0);
    expect(timeline.progressAtFrame(10)).toBe(0);
    expect(Number.isFinite(timeline.scrollDistance)).toBe(true);
    expect(Number.isFinite(timeline.heroExitEnd)).toBe(true);
    expect(Number.isFinite(timeline.storyDuration)).toBe(true);
  });
});
