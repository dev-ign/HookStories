import { useEffect, useId, useRef, useState } from "react";
import { useAudioPlayer } from "react-use-audio-player";

import { audioAssets } from "../../types/assets";
import { DockButton } from "./DockButton";
import { DockRange } from "./DockRange";
import { formatTime } from "./formatTime";
import { useAudioPlayhead } from "./useAudioPlayhead";

const loadOptions = {
  autoplay: true,
  html5: true,
  initialVolume: 0.18,
} as const;
const minimumPlayerVolume = 0.1;

function PlayIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5 translate-x-px" viewBox="0 0 24 24">
      <path d="M7 4.8 20 12 7 19.2Z" fill="currentColor" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24">
      <path d="M6.5 5h4v14h-4zM13.5 5h4v14h-4z" fill="currentColor" />
    </svg>
  );
}

function VolumeIcon() {
  return (
    <svg aria-hidden="true" className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
      <path d="M4 9.5h4L13.5 5v14L8 14.5H4z" fill="currentColor" />
      <path d="M17 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function DockAudioControls() {
  const [isVolumeOpen, setIsVolumeOpen] = useState(false);
  const volumeButtonRef = useRef<HTMLButtonElement>(null);
  const volumeControlRef = useRef<HTMLDivElement>(null);
  const volumePopoverId = useId();
  const {
    duration,
    getPosition,
    isLoading,
    isMuted,
    isPlaying,
    isReady,
    mute,
    pause,
    play,
    seek,
    setVolume,
    unmute,
    volume,
  } = useAudioPlayer(audioAssets.laloMaster, loadOptions);
  const { position, setPosition } = useAudioPlayhead(getPosition, isPlaying);
  const playbackDisabled = !isPlaying && (isLoading || !isReady);

  useEffect(() => {
    if (!isVolumeOpen) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (!volumeControlRef.current?.contains(event.target as Node)) {
        setIsVolumeOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsVolumeOpen(false);
        volumeButtonRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isVolumeOpen]);

  const handlePlayback = () => {
    if (isPlaying) {
      pause();
      return;
    }

    play();
  };

  const handleSeek = (seconds: number) => {
    seek(seconds);
    setPosition(seconds);
  };

  const handleVolume = (nextVolume: number) => {
    if (nextVolume === 0) {
      mute();
      return;
    }

    setVolume(Math.max(nextVolume, minimumPlayerVolume));
    unmute();
  };

  return (
    <div className="app-dock__audio flex min-w-0 flex-1 items-center gap-2.5 md:gap-4">
      <DockButton
        disabled={playbackDisabled}
        label={isPlaying ? "Pause song" : "Play song"}
        onPress={handlePlayback}
      >
        {isPlaying ? <PauseIcon /> : <PlayIcon />}
      </DockButton>

      <span
        aria-label="Elapsed time"
        className="w-[2.4rem] shrink-0 text-right text-xs font-medium tabular-nums text-white/75 md:text-sm"
      >
        {formatTime(position)}
      </span>

      <DockRange
        disabled={!isReady || duration <= 0}
        label="Seek audio"
        max={duration}
        onChange={handleSeek}
        step={0.01}
        value={position}
        variant="seek"
      />

      <div className="app-dock__volume relative shrink-0" ref={volumeControlRef}>
        <button
          aria-controls={volumePopoverId}
          aria-expanded={isVolumeOpen}
          aria-haspopup="dialog"
          aria-label="Adjust volume"
          className="app-dock__volume-button"
          onClick={() => setIsVolumeOpen((open) => !open)}
          ref={volumeButtonRef}
          type="button"
        >
          <VolumeIcon />
        </button>

        {isVolumeOpen ? (
          <div
            aria-label="Volume controls"
            className="app-dock__volume-popover"
            id={volumePopoverId}
            role="dialog"
          >
            <DockRange
              label="Volume"
              max={1}
              onChange={handleVolume}
              step={0.01}
              value={isMuted ? 0 : volume}
              variant="volume"
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
