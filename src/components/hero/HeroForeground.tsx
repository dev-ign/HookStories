import { brandAssets } from "../../types/assets";

export function HeroForeground() {
  return (
    <div className="hero-foreground pointer-events-none absolute inset-0 z-20 grid place-items-center px-6 text-center">
      <p className="hero-scroll-prompt absolute top-[14vh] text-sm font-normal uppercase tracking-[0.04em] text-white/60 md:text-xl">
        <span className="hero-scroll-prompt__label inline-block">SCROLL DOWN TO DRIFT DEEPER</span>
      </p>
      <h1 className="hero-title drop-shadow-[0_10px_36px_rgba(0,0,0,0.45)]">
        <span className="sr-only">LALÖ</span>
        <img
          src={brandAssets.laloHeaderText}
          alt=""
          aria-hidden="true"
          className="hero-title__image w-[min(46vw,30rem)] min-w-[13rem] select-none"
          draggable={false}
        />
      </h1>
      <p className="song-scene-title song-scene-title--estoy absolute top-[14.8vh] max-w-[calc(100vw-2rem)] text-center text-[clamp(2.4rem,5.4vw,4.25rem)] font-bold leading-tight tracking-[0.04em]">
        Estoy Mejor With Your Love
      </p>
      <p className="song-scene-title song-scene-title--amaneciendo absolute top-[14.8vh] max-w-[calc(100vw-2rem)] text-center text-[clamp(2.4rem,5.4vw,4.25rem)] font-bold leading-tight tracking-[0.04em]">
        Amaneciendo With Your Love
      </p>
      <p className="song-scene-title song-scene-title--be-careful absolute top-[14.8vh] max-w-[calc(100vw-2rem)] text-center text-[clamp(2.4rem,5.4vw,4.25rem)] font-bold leading-tight tracking-[0.04em]">
        Como Si Fuera De Vidrio<br/>Be Careful With Your Love
      </p>
    </div>
  );
}
