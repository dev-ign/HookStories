const LEGACY_HERO_EXIT_END = 0.16;
const LEGACY_STORY_DURATION = 1 - LEGACY_HERO_EXIT_END;
const HERO_EXIT_FRAME = 24;

export type FrameTimeline = {
  scrollDistance: number;
  heroExitEnd: number;
  storyDuration: number;
  frameAtProgress: (progress: number) => number;
  progressAtFrame: (frame: number) => number;
};

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

export function createFrameTimeline(frameCount: number, legacyScrollDistance: number): FrameTimeline {
  const safeFrameCount = Math.max(1, Math.floor(Number.isFinite(frameCount) ? frameCount : 1));
  const lastFrame = safeFrameCount - 1;
  const safeLegacyDistance = Math.max(
    0,
    Number.isFinite(legacyScrollDistance) ? legacyScrollDistance : 0,
  );

  if (lastFrame === 0) {
    return {
      scrollDistance: safeLegacyDistance,
      heroExitEnd: LEGACY_HERO_EXIT_END,
      storyDuration: LEGACY_STORY_DURATION,
      frameAtProgress: () => 0,
      progressAtFrame: () => 0,
    };
  }

  if (safeLegacyDistance === 0) {
    return {
      scrollDistance: 0,
      heroExitEnd: 0,
      storyDuration: 1,
      frameAtProgress: (progress) => clamp(progress, 0, 1) * lastFrame,
      progressAtFrame: (frame) => clamp(frame, 0, lastFrame) / lastFrame,
    };
  }

  const heroExitFrame = Math.min(HERO_EXIT_FRAME, lastFrame);
  const heroExitDistance = safeLegacyDistance * LEGACY_HERO_EXIT_END;
  const pixelsPerStoryFrame = (safeLegacyDistance * LEGACY_STORY_DURATION) / lastFrame;
  const remainingStoryDistance = (lastFrame - heroExitFrame) * pixelsPerStoryFrame;
  const scrollDistance = heroExitDistance + remainingStoryDistance;
  const heroExitEnd = heroExitDistance / scrollDistance;

  return {
    scrollDistance,
    heroExitEnd,
    storyDuration: 1 - heroExitEnd,
    frameAtProgress: (progress) => {
      const scrollPosition = clamp(progress, 0, 1) * scrollDistance;

      if (scrollPosition <= heroExitDistance) {
        return (scrollPosition / heroExitDistance) * heroExitFrame;
      }

      return clamp(
        heroExitFrame + (scrollPosition - heroExitDistance) / pixelsPerStoryFrame,
        0,
        lastFrame,
      );
    },
    progressAtFrame: (frame) => {
      const clampedFrame = clamp(frame, 0, lastFrame);

      if (clampedFrame <= heroExitFrame) {
        return (heroExitDistance * (clampedFrame / heroExitFrame)) / scrollDistance;
      }

      return (
        (heroExitDistance + (clampedFrame - heroExitFrame) * pixelsPerStoryFrame) / scrollDistance
      );
    },
  };
}
