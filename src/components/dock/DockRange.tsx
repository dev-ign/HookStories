import type { CSSProperties } from "react";

type DockRangeProps = {
  disabled?: boolean;
  label: string;
  max: number;
  min?: number;
  onChange: (value: number) => void;
  step?: number;
  value: number;
  variant: "seek" | "volume";
};

export function DockRange({
  disabled = false,
  label,
  max,
  min = 0,
  onChange,
  step = 1,
  value,
  variant,
}: DockRangeProps) {
  const safeMax = Number.isFinite(max) && max > min ? max : min;
  const safeValue = Number.isFinite(value) ? Math.min(Math.max(value, min), safeMax) : min;
  const progress = safeMax > min ? ((safeValue - min) / (safeMax - min)) * 100 : 0;
  const style = { "--dock-range-progress": `${progress}%` } as CSSProperties;
  const variantClass = variant === "seek" ? "app-dock__range--seek" : "app-dock__range--volume";

  return (
    <label className={`app-dock__range ${variantClass}`}>
      <span className="sr-only">{label}</span>
      <input
        aria-orientation={variant === "volume" ? "vertical" : undefined}
        className="app-dock__range-input"
        disabled={disabled}
        max={safeMax}
        min={min}
        onChange={(event) => onChange(Number(event.target.value))}
        step={step}
        style={style}
        type="range"
        value={safeValue}
      />
    </label>
  );
}
