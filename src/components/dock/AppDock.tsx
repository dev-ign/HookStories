import { DockButton } from "./DockButton";

function PlanetIcon() {
  return <span className="text-[28px] leading-none">♄</span>;
}

function SocialIcon() {
  return <span className="text-[22px] leading-none">⌯</span>;
}

function SatelliteIcon() {
  return <span className="text-[24px] leading-none">⌁</span>;
}

function PlayIcon() {
  return <span className="ml-0.5 text-[23px] leading-none">▶</span>;
}

export function AppDock() {
  const handleStreamingPress = () => undefined;
  const handleSocialPress = () => undefined;
  const handleSubscribePress = () => undefined;
  const handlePlayPress = () => undefined;

  return (
    <nav className="app-dock fixed bottom-6 left-1/2 z-40 flex w-[min(calc(100vw-2rem),54rem)] -translate-x-1/2 items-center gap-6 rounded-full px-5 py-4 shadow-[1.5px_4.7px_12.6px_rgba(0,0,0,0.35)] backdrop-blur-xl md:bottom-8 md:gap-[3.75rem] md:px-6 md:py-5">
      <div className="flex shrink-0 items-center gap-4 md:gap-10">
        <DockButton label="Open streaming links" onPress={handleStreamingPress}>
          <PlanetIcon />
        </DockButton>
        <DockButton label="Open artist social links" onPress={handleSocialPress}>
          <SocialIcon />
        </DockButton>
        <DockButton label="Open subscribe form" onPress={handleSubscribePress}>
          <SatelliteIcon />
        </DockButton>
      </div>

      <div className="flex min-w-0 flex-1 items-center gap-3 md:gap-[1.375rem]">
        <DockButton label="Play song" onPress={handlePlayPress}>
          <PlayIcon />
        </DockButton>
        <div className="app-dock__progress relative h-[22px] min-w-28 flex-1 overflow-hidden rounded-full bg-white/20 shadow-[1px_2px_14px_rgba(0,0,0,0.25)] backdrop-blur">
          <div className="absolute inset-y-0 left-0 w-[45%] rounded-full bg-gradient-to-r from-[#d6dadd] to-[#8b9198] shadow-[1px_2px_14px_rgba(0,0,0,0.25)]" />
        </div>
      </div>
    </nav>
  );
}
