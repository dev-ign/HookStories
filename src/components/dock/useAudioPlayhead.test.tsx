import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useAudioPlayhead } from "./useAudioPlayhead";

describe("useAudioPlayhead", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("samples immediately and at a bounded interval while playing", () => {
    vi.useFakeTimers();
    const getPosition = vi.fn(() => 6);
    const { result } = renderHook(() => useAudioPlayhead(getPosition, true));

    expect(getPosition).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(1_000);
    });

    expect(getPosition).toHaveBeenCalledTimes(5);

    act(() => {
      result.current.setPosition(42);
    });

    expect(result.current.position).toBe(42);
  });

  it("stops its interval on pause and unmount", () => {
    vi.useFakeTimers();
    const getPosition = vi.fn(() => 6);
    const { rerender, unmount } = renderHook(
      ({ isPlaying }: { isPlaying: boolean }) => useAudioPlayhead(getPosition, isPlaying),
      { initialProps: { isPlaying: true } },
    );

    rerender({ isPlaying: false });
    const callsAfterPause = getPosition.mock.calls.length;

    act(() => {
      vi.advanceTimersByTime(1_000);
    });

    expect(getPosition).toHaveBeenCalledTimes(callsAfterPause);

    rerender({ isPlaying: true });
    const callsBeforeUnmount = getPosition.mock.calls.length;
    unmount();

    act(() => {
      vi.advanceTimersByTime(1_000);
    });

    expect(getPosition).toHaveBeenCalledTimes(callsBeforeUnmount);
  });
});
