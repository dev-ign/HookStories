import { DockButton } from "./DockButton";
import { DockAudioControls } from "./DockAudioControls";

function PlanetIcon() {
  return <span className="text-[28px] leading-none">♄</span>;
}

function SocialIcon() {
  return <span className="text-[22px] leading-none">⌯</span>;
}

function SatelliteIcon() {
  return <span className="text-[24px] leading-none">⌁</span>;
}

export function AppDock() {
  const handleStreamingPress = () => undefined;
  const handleSocialPress = () => undefined;
  const handleSubscribePress = () => undefined;

  return (
    <nav
      aria-label="Audio player"
      className="app-dock fixed bottom-4 left-1/2 z-40 flex w-[min(calc(100vw-1rem),54rem)] -translate-x-1/2 items-center rounded-full px-2.5 py-2.5 shadow-[1.5px_4.7px_12.6px_rgba(0,0,0,0.35)] backdrop-blur-xl md:bottom-8 md:w-[min(calc(100vw-2rem),68rem)] md:gap-[3.75rem] md:px-6 md:py-5"
    >
      <div className="hidden shrink-0 items-center gap-10 md:flex">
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

      <DockAudioControls />
    </nav>
  );
}
