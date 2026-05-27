import { useCallback, useEffect, useRef, useState } from "react";

const PLAYHEAD_SAMPLE_INTERVAL_MS = 250;

function safePosition(position: number): number {
  return Number.isFinite(position) && position >= 0 ? position : 0;
}

export function useAudioPlayhead(getPosition: () => number, isPlaying: boolean) {
  const getPositionRef = useRef(getPosition);
  const [position, setPosition] = useState(0);

  useEffect(() => {
    getPositionRef.current = getPosition;
  }, [getPosition]);

  const samplePosition = useCallback(() => {
    setPosition(safePosition(getPositionRef.current()));
  }, []);

  useEffect(() => {
    samplePosition();

    if (!isPlaying) {
      return;
    }

    const intervalId = window.setInterval(samplePosition, PLAYHEAD_SAMPLE_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [isPlaying, samplePosition]);

  const setImmediatePosition = useCallback((nextPosition: number) => {
    setPosition(safePosition(nextPosition));
  }, []);

  return { position, setPosition: setImmediatePosition };
}
