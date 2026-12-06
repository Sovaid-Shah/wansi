"use client";

import { Icon } from "./Icon";

export function QtyStepper({
  value,
  onChange,
  min = 1,
  max = 99,
  disabled = false,
  label = "item",
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <div className="inline-flex h-11 items-center border border-line-strong">
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={disabled || value <= min}
        aria-label={`Decrease quantity of ${label}`}
        className="flex h-full w-10 cursor-pointer items-center justify-center disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Icon name="minus" size={14} />
      </button>
      <span className="w-8 text-center text-[14px] tabular-nums" aria-live="polite" aria-label={`Quantity ${value}`}>
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={disabled || value >= max}
        aria-label={`Increase quantity of ${label}`}
        className="flex h-full w-10 cursor-pointer items-center justify-center disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Icon name="plus" size={14} />
      </button>
    </div>
  );
}
