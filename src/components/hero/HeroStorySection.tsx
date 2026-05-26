import { AppDock } from "../dock/AppDock";
import { videoAssets } from "../../types/assets";
import { CanvasBackgroundScrub } from "./CanvasBackgroundScrub";
import { HeroForeground } from "./HeroForeground";

export function HeroStorySection() {
  return (
    <CanvasBackgroundScrub
      frameBasePath={videoAssets.storyFrames}
      frameCount={videoAssets.storyFrameCount}
      frameRate={videoAssets.storyFrameRate}
      webmSrc={videoAssets.storyWebm}
      mp4Src={videoAssets.storyMp4}
      posterSrc={videoAssets.storyPoster}
    >
      <div className="hero-gradient-overlay absolute inset-0 z-10" />
      <div className="hero-radial-overlay absolute inset-0 z-10" />
      <HeroForeground />
      <AppDock />
    </CanvasBackgroundScrub>
  );
}
