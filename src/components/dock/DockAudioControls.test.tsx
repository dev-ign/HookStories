import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { audioAssets } from "../../types/assets";
import { DockAudioControls } from "./DockAudioControls";

const mocks = vi.hoisted(() => ({
  getPosition: vi.fn(() => 24.9),
  mute: vi.fn(),
  pause: vi.fn(),
  play: vi.fn(),
  seek: vi.fn(),
  setPlayhead: vi.fn(),
  setVolume: vi.fn(),
  unmute: vi.fn(),
  useAudioPlayer: vi.fn(),
  useAudioPlayhead: vi.fn(),
}));

vi.mock("react-use-audio-player", () => ({
  useAudioPlayer: mocks.useAudioPlayer,
}));

vi.mock("./useAudioPlayhead", () => ({
  useAudioPlayhead: mocks.useAudioPlayhead,
}));

function player(overrides: Record<string, unknown> = {}) {
  return {
    duration: 150.28,
    getPosition: mocks.getPosition,
    isLoading: false,
    isMuted: false,
    isPlaying: false,
    isReady: true,
    mute: mocks.mute,
    pause: mocks.pause,
    play: mocks.play,
    seek: mocks.seek,
    setVolume: mocks.setVolume,
    unmute: mocks.unmute,
    volume: 0.18,
    ...overrides,
  };
}

describe("DockAudioControls", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useAudioPlayhead.mockReturnValue({
      position: 24.9,
      setPosition: mocks.setPlayhead,
    });
    mocks.useAudioPlayer.mockReturnValue(player());
  });

  it("loads the track for HTML5 autoplay at the initial dock volume", () => {
    render(<DockAudioControls />);

    expect(mocks.useAudioPlayer).toHaveBeenCalledWith(audioAssets.laloMaster, {
      autoplay: true,
      html5: true,
      initialVolume: 0.18,
    });
  });

  it("shows elapsed time and lets a paused listener start playback", async () => {
    const user = userEvent.setup();
    render(<DockAudioControls />);

    expect(screen.getByLabelText("Elapsed time")).toHaveTextContent("0:24");
    expect(screen.queryByRole("status", { name: "Elapsed time" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Play song" }));

    expect(mocks.play).toHaveBeenCalledOnce();
  });

  it("shows pause while playing and pauses playback", async () => {
    const user = userEvent.setup();
    mocks.useAudioPlayer.mockReturnValue(player({ isPlaying: true }));
    render(<DockAudioControls />);

    await user.click(screen.getByRole("button", { name: "Pause song" }));

    expect(mocks.pause).toHaveBeenCalledOnce();
  });

  it("seeks immediately when the progress range changes", () => {
    render(<DockAudioControls />);

    fireEvent.change(screen.getByRole("slider", { name: "Seek audio" }), {
      target: { value: "42" },
    });

    expect(mocks.seek).toHaveBeenCalledWith(42);
    expect(mocks.setPlayhead).toHaveBeenCalledWith(42);
  });

  it("reveals the volume slider only after the volume button is pressed", async () => {
    const user = userEvent.setup();
    render(<DockAudioControls />);

    expect(screen.queryByRole("slider", { name: "Volume" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Adjust volume" }));

    expect(screen.getByRole("slider", { name: "Volume" })).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Volume" })).toHaveAttribute(
      "aria-orientation",
      "vertical",
    );
  });

  it("closes the volume popover after clicking outside it", async () => {
    const user = userEvent.setup();
    render(<DockAudioControls />);

    await user.click(screen.getByRole("button", { name: "Adjust volume" }));
    await user.click(screen.getByRole("button", { name: "Play song" }));

    expect(screen.queryByRole("slider", { name: "Volume" })).not.toBeInTheDocument();
  });

  it("closes the volume popover with Escape and restores trigger focus", async () => {
    const user = userEvent.setup();
    render(<DockAudioControls />);
    const volumeButton = screen.getByRole("button", { name: "Adjust volume" });

    await user.click(volumeButton);
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("slider", { name: "Volume" })).not.toBeInTheDocument();
    expect(volumeButton).toHaveFocus();
  });

  it("sets a nonzero volume and unmutes the track", async () => {
    const user = userEvent.setup();
    render(<DockAudioControls />);

    await user.click(screen.getByRole("button", { name: "Adjust volume" }));
    fireEvent.change(screen.getByRole("slider", { name: "Volume" }), {
      target: { value: "0.65" },
    });

    expect(mocks.setVolume).toHaveBeenCalledWith(0.65);
    expect(mocks.unmute).toHaveBeenCalledOnce();
  });

  it("raises a quiet nonzero range value to the supported volume floor and unmutes", async () => {
    const user = userEvent.setup();
    render(<DockAudioControls />);

    await user.click(screen.getByRole("button", { name: "Adjust volume" }));
    fireEvent.change(screen.getByRole("slider", { name: "Volume" }), {
      target: { value: "0.05" },
    });

    expect(mocks.setVolume).toHaveBeenCalledWith(0.1);
    expect(mocks.unmute).toHaveBeenCalledOnce();
  });

  it("mutes without sending an unsupported zero volume to the player", async () => {
    const user = userEvent.setup();
    render(<DockAudioControls />);

    await user.click(screen.getByRole("button", { name: "Adjust volume" }));
    fireEvent.change(screen.getByRole("slider", { name: "Volume" }), {
      target: { value: "0" },
    });

    expect(mocks.setVolume).not.toHaveBeenCalled();
    expect(mocks.mute).toHaveBeenCalledOnce();
  });

  it("disables play while the track is loading", () => {
    mocks.useAudioPlayer.mockReturnValue(player({ isLoading: true, isReady: false }));
    render(<DockAudioControls />);

    expect(screen.getByRole("button", { name: "Play song" })).toBeDisabled();
  });
});
