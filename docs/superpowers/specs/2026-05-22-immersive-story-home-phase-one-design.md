# Immersive Story Home Phase One Design

## Goal

Build the first phase of the immersive music storefront home page: a cinematic, scroll-scrubbed hero that transitions from the first supplied video into the second supplied video, with a fixed app-style dock based on the referenced Figma design.

## Source References

- Figma file: `Songs`
- Canvas reference: `Lalo STory`, node `3104:2`
- Hero reference frame: `Desktop - 1`, node `3104:4`
- Fixed dock reference frame: node `3105:62`
- Hero video source: `/Users/jonathanferreira/Downloads/hf_20260522_202932_c71b0e68-140b-4af7-8f1e-1620f1edeb69.mp4`
- Second scene video source: `/Users/jonathanferreira/Downloads/hf_20260522_205721_472e48d2-4598-4161-9a62-4eead23497e6.mp4`
- Font source: `/Users/jonathanferreira/.Trash/Switzer_Complete`

## Visual Direction

The page should use the Figma design as the visual anchor. The hero is full viewport height with a cinematic neon coastal background, centered title treatment, subtle scroll prompt, and a glassmorphic dock fixed near the bottom center. All sections in this phase are `100vh`.

The video stack must preserve the Figma layering:

1. Full-bleed video background.
2. Full-frame gradient overlay.
3. Radial gradient overlay above the video and gradient treatment for text legibility.
4. Foreground story elements.
5. Fixed app dock.

The overlay is a required part of the design, not decorative polish. It should match the Figma intent: a darkened, atmospheric radial gradient that keeps white and metallic foreground elements readable over bright video areas.

## Interaction Model

The scrolling story and the dock interactions are separate systems.

The scroll system controls the hero scene:

- The first WebM video scrubs smoothly against scroll progress using GSAP ScrollTrigger.
- The scene begins with a brief background-only moment.
- Foreground elements fade and slide into view after that lead-in.
- Foreground elements fade and slide out before the transition completes.
- The second WebM video crossfades in as the next scene.
- The page remains pinned during the scrubbed story timeline.

The dock system controls future popovers and playback actions:

- Streaming icon: opens streaming links popover in a later phase.
- Social icon: opens artist social links popover in a later phase.
- Satellite icon: opens subscribe/email input popover in a later phase.
- Play icon: plays the song in a later phase.

For phase one, these controls should be accessible placeholders with stable event handler names and labels. They must not navigate or control the scroll animation.

## Architecture

Use React, TypeScript, Tailwind CSS, GSAP, and ScrollTrigger. Keep the motion architecture decoupled from the app dock architecture so future popovers and audio playback can be added without rewriting the scroll scene.

Recommended component structure:

- `HomePage`: page composition only.
- `HeroStorySection`: owns the pinned hero scene and GSAP timeline.
- `ScrubVideoLayer`: renders and prepares the scrubbed videos.
- `SceneTransitionLayer`: manages first-to-second video opacity and scene transition state.
- `HeroForeground`: renders title, scroll prompt, and foreground story elements.
- `AppDock`: fixed glass dock shell, layout, and action wiring.
- `DockButton`: reusable accessible icon button.
- `useScrollScrubbedVideo`: maps ScrollTrigger progress to video `currentTime`.
- `usePrefersReducedMotion`: disables frame scrubbing and uses a simpler non-motion presentation when needed.

## Asset Handling

Convert the two MP4 videos to WebM before implementation use. The WebM files should be placed in the project public/static asset path used by the current app structure. The videos should be encoded for scroll scrubbing, with frequent enough keyframes to avoid choppy seeking.

Install or reference the Switzer font locally from the provided font folder. Define it as the primary app font family and use it for the hero prompt and any dock text or future labels.

Dock icons should initially match the Figma frame. They can come from downloaded Figma assets or local equivalents, but their component API should allow them to be swapped later without changing dock layout code.

## Motion Guidelines

Use GSAP for all scroll-driven and timeline-based animation. Use transform and opacity for foreground movement. Avoid layout-affecting animation properties.

The hero timeline should include these phases:

1. Background-only intro.
2. Foreground slide/fade in.
3. First video scrub continuation.
4. Foreground slide/fade out.
5. Second video crossfade in.

Use `gsap.context()` or equivalent cleanup-safe setup in React effects. Register ScrollTrigger once. Clean up timelines and triggers on unmount. Keep frequently changing scroll/video values in refs rather than React state.

## Styling Guidelines

Use Tailwind for layout and visual styling, with readable class grouping and stable class names or data hooks for major elements:

- `hero-story`
- `hero-video-layer`
- `hero-gradient-overlay`
- `hero-radial-overlay`
- `hero-foreground`
- `app-dock`
- `app-dock__button`
- `app-dock__progress`

The implementation should avoid large anonymous inline style blocks except where a complex gradient is clearer or more faithful to the Figma source. The radial overlay may use a named CSS utility or a small local CSS class if that is more maintainable than a long arbitrary Tailwind value.

## Accessibility and Fallbacks

Dock buttons must use semantic `button` elements and accessible labels even before popovers are implemented.

When `prefers-reduced-motion` is enabled, the hero should show a static or minimally animated video/poster presentation, skip frame-synced scrubbing, and keep foreground fades simple.

The video elements should be muted and playsInline where needed for reliable browser behavior. The song play button remains a placeholder in phase one and should not be wired to the background videos.

## Verification Requirements

Phase one is complete only when:

- TypeScript passes.
- Lint passes.
- The app runs without console errors.
- The two videos are converted to WebM and referenced from the app.
- The Switzer font is loaded and applied.
- The hero occupies `100vh`.
- The dock is fixed and visually matches the Figma dock direction.
- The gradient and radial overlay sit above the video and below foreground content.
- The first video scrubs from scroll progress.
- Foreground elements fade/slide in after a background-only lead-in.
- Foreground elements fade/slide out before the second scene takes over.
- The second video crossfades in.
- Dock buttons are accessible placeholders and do not navigate.

## Out of Scope for Phase One

- Functional popovers for streaming, social, or subscribe.
- Song playback wiring.
- Commerce or storefront purchase flows.
- Additional sections beyond the first hero-to-second-scene transition.
- Canvas frame-sequence rendering unless native video scrubbing fails during testing.

## Spec Self-Review

- Placeholder scan: no unresolved placeholders remain.
- Internal consistency: the scroll story and dock interaction systems are intentionally separate.
- Scope check: this phase is focused on the home hero, fixed dock shell, first video scrub, and second video transition.
- Ambiguity check: the radial gradient overlay is explicitly required above the video layer for text legibility.
