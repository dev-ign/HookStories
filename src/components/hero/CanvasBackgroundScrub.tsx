import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { createFrameTimeline } from "./frameTimeline";

gsap.registerPlugin(ScrollTrigger);

const MIN_SCROLL_DISTANCE = 6000;
const SCROLL_PIXELS_PER_SECOND = 240;
const MOBILE_SCROLL_PIXELS_PER_SECOND = 280;
const MOBILE_MEDIA_QUERY = "(max-width: 767px), (pointer: coarse)";
const FRAME_LERP = 0.11;
const FRAME_UPDATE_THRESHOLD = 0.05;
const DESKTOP_CACHE_SIZE = 40;
const MOBILE_CACHE_SIZE = 18;
const DESKTOP_PRELOAD_RADIUS = 10;
const MOBILE_PRELOAD_RADIUS = 5;
const DESKTOP_INITIAL_PRELOAD_COUNT = 24;
const MOBILE_INITIAL_PRELOAD_COUNT = 12;
const AMANECIENDO_HANDOFF_FRAME = 336;
const BE_CAREFUL_HANDOFF_FRAME = 696;
const CAPTION_ENTER_DURATION = 0.2;
const CAPTION_EXIT_LEAD = 0.04;

type CanvasBackgroundScrubProps = {
  children: ReactNode;
  frameBasePath: string;
  frameCount: number;
  frameRate: number;
  mp4Src: string;
  posterSrc: string;
  webmSrc: string;
};

type FrameCache = Map<number, HTMLImageElement>;

function frameSrc(basePath: string, index: number) {
  return `${basePath}/frame-${String(index).padStart(4, "0")}.webp`;
}

function drawCoverImage(
  context: CanvasRenderingContext2D,
  image: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  targetWidth: number,
  targetHeight: number,
) {
  const scale = Math.max(targetWidth / sourceWidth, targetHeight / sourceHeight);
  const width = sourceWidth * scale;
  const height = sourceHeight * scale;
  const x = (targetWidth - width) / 2;
  const y = (targetHeight - height) / 2;

  context.clearRect(0, 0, targetWidth, targetHeight);
  context.drawImage(image, x, y, width, height);
}

export function CanvasBackgroundScrub({
  children,
  frameBasePath,
  frameCount,
  frameRate,
  mp4Src,
  posterSrc,
  webmSrc,
}: CanvasBackgroundScrubProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prefersReducedMotion = usePrefersReducedMotion();
  const [isCanvasReady, setIsCanvasReady] = useState(false);
  const [useMediaFallback, setUseMediaFallback] = useState(false);
  const showPosterOnly = prefersReducedMotion;

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;

    if (!section || !canvas || showPosterOnly || useMediaFallback) {
      return;
    }

    const context2d = canvas.getContext("2d", { alpha: false, desynchronized: true });

    if (!context2d) {
      setUseMediaFallback(true);
      return;
    }

    const isMobile = window.matchMedia(MOBILE_MEDIA_QUERY).matches;
    const maxCachedFrames = isMobile ? MOBILE_CACHE_SIZE : DESKTOP_CACHE_SIZE;
    const preloadRadius = isMobile ? MOBILE_PRELOAD_RADIUS : DESKTOP_PRELOAD_RADIUS;
    const initialPreloadCount = isMobile ? MOBILE_INITIAL_PRELOAD_COUNT : DESKTOP_INITIAL_PRELOAD_COUNT;
    const duration = frameCount / frameRate;
    const pixelsPerSecond = isMobile ? MOBILE_SCROLL_PIXELS_PER_SECOND : SCROLL_PIXELS_PER_SECOND;
    const legacyScrollDistance = Math.max(MIN_SCROLL_DISTANCE, Math.round(duration * pixelsPerSecond));
    const frameTimeline = createFrameTimeline(frameCount, legacyScrollDistance);
    const scrollDistance = frameTimeline.scrollDistance;
    const heroExitEnd = frameTimeline.heroExitEnd;
    const timelineDuration = heroExitEnd + frameTimeline.storyDuration;
    const amaneciendoHandoffPosition = frameTimeline.progressAtFrame(AMANECIENDO_HANDOFF_FRAME);
    const beCarefulHandoffPosition = frameTimeline.progressAtFrame(BE_CAREFUL_HANDOFF_FRAME);
    const firstCaptionExitPosition = heroExitEnd + CAPTION_ENTER_DURATION;
    const firstCaptionExitDuration = amaneciendoHandoffPosition - firstCaptionExitPosition;
    const secondCaptionExitPosition = amaneciendoHandoffPosition + CAPTION_ENTER_DURATION;
    const secondCaptionExitDuration =
      beCarefulHandoffPosition - CAPTION_EXIT_LEAD - secondCaptionExitPosition;
    const cache: FrameCache = new Map();
    const pendingFrames = new Set<number>();
    const targetFrame = { value: 0 };
    let smoothedFrame = 0;
    let renderedFrame = -1;
    let isActive = true;

    const touchFrame = (index: number, image: HTMLImageElement) => {
      cache.delete(index);
      cache.set(index, image);

      while (cache.size > maxCachedFrames) {
        const oldestIndex = cache.keys().next().value as number | undefined;

        if (oldestIndex === undefined || Math.abs(oldestIndex - renderedFrame) <= 2) {
          break;
        }

        cache.delete(oldestIndex);
      }
    };

    const drawFrame = (index: number) => {
      const image = cache.get(index);

      if (!image || !image.complete || image.naturalWidth === 0) {
        return false;
      }

      const rect = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(rect.width * ratio));
      const height = Math.max(1, Math.round(rect.height * ratio));

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      drawCoverImage(context2d, image, image.naturalWidth, image.naturalHeight, width, height);
      touchFrame(index, image);
      renderedFrame = index;
      return true;
    };

    const loadFrame = (index: number, critical = false) => {
      const clampedIndex = Math.max(0, Math.min(frameCount - 1, index));

      if (cache.has(clampedIndex) || pendingFrames.has(clampedIndex)) {
        return;
      }

      pendingFrames.add(clampedIndex);
      const image = new Image();
      image.decoding = "async";
      image.src = frameSrc(frameBasePath, clampedIndex);
      image.onload = () => {
        if (!isActive) {
          return;
        }

        pendingFrames.delete(clampedIndex);
        touchFrame(clampedIndex, image);

        if (renderedFrame < 0 || Math.abs(clampedIndex - Math.round(smoothedFrame)) <= 1) {
          drawFrame(clampedIndex);
        }

        if (clampedIndex === 0) {
          targetFrame.value = 0;
          smoothedFrame = 0;
          drawFrame(0);
          setIsCanvasReady(true);
          ScrollTrigger.refresh();
        }
      };
      image.onerror = () => {
        pendingFrames.delete(clampedIndex);

        if (critical && isActive) {
          setUseMediaFallback(true);
        }
      };
    };

    const preloadAround = (index: number) => {
      loadFrame(index, index === 0);

      for (let distance = 1; distance <= preloadRadius; distance += 1) {
        loadFrame(index + distance);
        loadFrame(index - distance);
      }
    };

    loadFrame(0, true);

    for (let index = 1; index < initialPreloadCount; index += 1) {
      loadFrame(index);
    }

    const lenis = new Lenis({
      autoRaf: false,
      lerp: isMobile ? 0.085 : 0.075,
      smoothWheel: true,
      syncTouch: false,
    });

    const removeLenisScrollListener = lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => {
      lenis.raf(time * 1000);

      const difference = targetFrame.value - smoothedFrame;

      if (Math.abs(difference) > FRAME_UPDATE_THRESHOLD) {
        smoothedFrame += difference * FRAME_LERP;
        const frameIndex = Math.round(smoothedFrame);
        preloadAround(frameIndex);

        if (frameIndex !== renderedFrame) {
          drawFrame(frameIndex);
        }
      }
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const resizeObserver = new ResizeObserver(() => {
      if (renderedFrame >= 0) {
        drawFrame(renderedFrame);
      }
    });
    resizeObserver.observe(canvas);

    const context = gsap.context(() => {
      gsap.set(".hero-title, .hero-scroll-prompt", { autoAlpha: 1, y: 0 });
      gsap.set(".hero-title__image, .hero-scroll-prompt__label, .app-dock", { autoAlpha: 0, y: 42 });
      gsap.set(".song-scene-title", { autoAlpha: 0, y: 72 });

      gsap
        .timeline({ defaults: { ease: "power3.out" }, delay: 0.42 })
        .to(".hero-scroll-prompt__label", { autoAlpha: 1, y: 0, duration: 0.78 })
        .to(".hero-title__image", { autoAlpha: 1, y: 0, duration: 1 }, "-=0.62")
        .to(".app-dock", { autoAlpha: 1, y: 0, duration: 0.8 }, "-=0.68")
        .to(".hero-scroll-prompt__label", {
          y: -7,
          duration: 1.15,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });

      const progress = { value: 0 };
      const timeline = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: `+=${scrollDistance}`,
          scrub: 1.5,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      timeline
        .addLabel("heroExit", 0)
        .fromTo(
          ".hero-title",
          { autoAlpha: 1, y: 0 },
          { autoAlpha: 0, y: -96, duration: heroExitEnd, immediateRender: false, overwrite: "auto" },
          "heroExit",
        )
        .fromTo(
          ".hero-scroll-prompt",
          { autoAlpha: 1, y: 0 },
          { autoAlpha: 0, y: -72, duration: heroExitEnd, immediateRender: false, overwrite: "auto" },
          "heroExit",
        )
        .addLabel("storyScrub", heroExitEnd)
        .addLabel("firstCaptionExit", firstCaptionExitPosition)
        .addLabel("secondCaptionEnter", amaneciendoHandoffPosition)
        .addLabel("secondCaptionExit", secondCaptionExitPosition)
        .addLabel("thirdCaptionEnter", beCarefulHandoffPosition)
        .to(progress, {
          value: 1,
          duration: timelineDuration,
          ease: "none",
          onUpdate: () => {
            targetFrame.value = frameTimeline.frameAtProgress(progress.value);
          },
        }, 0)
        .to(".hero-media-layer", { scale: 1.066, duration: 0.58 }, "storyScrub+=0.2")
        .fromTo(
          ".song-scene-title--estoy",
          { autoAlpha: 0, y: 72 },
          { autoAlpha: 1, y: 0, duration: CAPTION_ENTER_DURATION },
          "storyScrub",
        )
        .to(
          ".song-scene-title--estoy",
          { autoAlpha: 0, y: 72, duration: firstCaptionExitDuration },
          "firstCaptionExit",
        )
        .fromTo(
          ".song-scene-title--amaneciendo",
          { autoAlpha: 0, y: 72 },
          { autoAlpha: 1, y: 0, duration: CAPTION_ENTER_DURATION },
          "secondCaptionEnter",
        )
        .to(
          ".song-scene-title--amaneciendo",
          { autoAlpha: 0, y: 72, duration: secondCaptionExitDuration },
          "secondCaptionExit",
        )
        .fromTo(
          ".song-scene-title--be-careful",
          { autoAlpha: 0, y: 72 },
          { autoAlpha: 1, y: 0, duration: CAPTION_ENTER_DURATION },
          "thirdCaptionEnter",
        );
    }, section);

    ScrollTrigger.refresh();

    return () => {
      isActive = false;
      context?.revert();
      resizeObserver.disconnect();
      removeLenisScrollListener();
      gsap.ticker.remove(tick);
      lenis.destroy();
      cache.clear();
      pendingFrames.clear();
    };
  }, [frameBasePath, frameCount, frameRate, showPosterOnly, useMediaFallback]);

  return (
    <section ref={sectionRef} className="hero-story relative h-screen overflow-hidden bg-[#090d13]">
      <div className="hero-media-layer absolute inset-0 overflow-hidden">
        <img
          src={posterSrc}
          alt=""
          aria-hidden="true"
          className="hero-poster absolute inset-0 h-full w-full scale-105 object-cover"
        />
        {!showPosterOnly && !useMediaFallback && (
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className={`hero-canvas absolute inset-0 h-full w-full scale-105 object-cover ${
              isCanvasReady ? "visible" : "invisible"
            }`}
          />
        )}
        {!showPosterOnly && useMediaFallback && (
          <video
            aria-hidden="true"
            className="hero-video absolute inset-0 h-full w-full scale-105 object-cover"
            muted
            playsInline
            poster={posterSrc}
            preload="auto"
            disablePictureInPicture
          >
            <source src={webmSrc} type="video/webm" />
            <source src={mp4Src} type="video/mp4" />
          </video>
        )}
      </div>
      {!showPosterOnly && !isCanvasReady && !useMediaFallback && (
        <p
          role="status"
          className="pointer-events-none absolute bottom-10 left-1/2 z-20 -translate-x-1/2 text-xs uppercase tracking-[0.22em] text-white/55"
        >
          Loading scene
        </p>
      )}
      {children}
    </section>
  );
}
