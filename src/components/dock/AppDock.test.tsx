import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AppDock } from "./AppDock";

vi.mock("./DockAudioControls", () => ({
  DockAudioControls: () => <div>Audio controls</div>,
}));

describe("AppDock", () => {
  afterEach(() => {
    cleanup();
  });

  it("keeps the compact mobile width while allowing more desktop room for audio controls", () => {
    render(<AppDock />);

    const dock = screen.getByRole("navigation", { name: "Audio player" });

    expect(dock).toHaveClass("w-[min(calc(100vw-1rem),54rem)]");
    expect(dock).toHaveClass("md:w-[min(calc(100vw-2rem),68rem)]");
  });
});
