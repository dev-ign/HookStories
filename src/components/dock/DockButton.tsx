import type { ReactNode } from "react";

type DockButtonProps = {
  label: string;
  children: ReactNode;
  onPress: () => void;
};

export function DockButton({ label, children, onPress }: DockButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      className="app-dock__button group relative grid h-12 w-12 place-items-center rounded-full text-white/80 transition duration-300 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
      onClick={onPress}
    >
      <span className="grid h-9 w-9 place-items-center transition duration-300 group-hover:scale-105">
        {children}
      </span>
    </button>
  );
}
