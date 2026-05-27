# Vertical Volume Popover Design

## Goal

Replace the always-visible horizontal volume range in the audio dock with an
Apple-style volume control: the dock shows only a volume icon until the user
opens a compact popover containing a vertical volume slider.

## Interaction

- The volume icon becomes an accessible button.
- Clicking the volume button opens or closes the popover.
- Clicking outside the volume control closes the popover.
- Pressing `Escape` while it is open closes the popover and returns focus to
  the volume button.
- The vertical slider remains keyboard operable and is labeled `Volume`.

## Visual Design

- The popover is anchored above the volume button and does not change the
  dock's inline width while open.
- It uses a compact rounded, translucent capsule aligned with the existing
  glass dock styling.
- The slider track runs vertically, with louder volume at the top and muted
  volume at the bottom.
- Neither the song progress slider nor the volume slider displays a circular
  thumb; their filled and unfilled tracks continue to show current values.

## Components And State

- `DockAudioControls` owns whether the popover is open, the toggle button,
  focus restoration, and outside-click/keyboard dismissal.
- `DockRange` keeps its shared range behavior and supports an orientation
  appropriate to the `volume` variant without affecting the seek slider.
- `src/styles/index.css` defines the popover placement and vertical range
  appearance while leaving the seek range styling intact.

## Audio Behavior

- Existing playback and seeking behavior does not change.
- Moving volume to `0` mutes through the existing audio-player API.
- Selecting a nonzero value unmutes the audio and preserves the current
  minimum supported nonzero volume behavior.

## Verification

- Component tests cover hidden-by-default behavior, opening via the icon,
  changing volume while open, outside-click dismissal, and `Escape`
  dismissal/focus restoration.
- Run the existing automated checks relevant to the changed dock controls.
- Verify the rendered dock in a browser to confirm the popover position,
  vertical direction, thumb-free track appearance, and layout at
  representative viewport widths.
