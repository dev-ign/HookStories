import { useLayoutEffect } from "react";
import { HeroStorySection } from "../components/hero/HeroStorySection";

export function HomePage() {
  useLayoutEffect(() => {
    const priorScrollRestoration = window.history.scrollRestoration;

    window.history.scrollRestoration = "manual";
    window.scrollTo({ top: 0, left: 0 });

    return () => {
      window.history.scrollRestoration = priorScrollRestoration;
    };
  }, []);

  return (
    <main className="min-h-screen bg-[#090d13] text-white">
      <HeroStorySection />
    </main>
  );
}
