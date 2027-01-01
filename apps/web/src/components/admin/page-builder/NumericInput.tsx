"use client";

import { useState, type KeyboardEvent } from "react";

const roundClean = (n: number) => Math.round(n * 100) / 100;

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function isValidDraft(raw: string, allowNegative: boolean, allowDecimal: boolean): boolean {
  if (raw === "") return true;
  if (allowNegative && allowDecimal) return /^-?\d*(?:\.\d*)?$/.test(raw);
  if (allowNegative) return /^-?\d*$/.test(raw);
  if (allowDecimal) return /^\d*(?:\.\d*)?$/.test(raw);
  return /^\d*$/.test(raw);
}

/**
 * Reliable numeric text input for Page Builder & Admin forms:
 * - Uses `type="text"` + `inputMode` so both top-row digits and Numpad keys (including minus &
 *   decimal) always work without browser `<input type="number">` quirks.
 * - Buffers in-progress typing in local `draft` state and ONLY clamps to `[min, max]` on blur or
 *   Enter — never hijacking the first digit (e.g. typing "22" into a `min=8` field no longer jumps
 *   to "8" -> "82").
 * - Supports `ArrowUp` / `ArrowDown` (±step, default ±1) and `Shift + ArrowUp` / `Shift + ArrowDown`
 *   (±shiftStep, default ±10), starting from the live computed value when the field is unset.
 */
export function NumericInput({
  id,
  className,
  value,
  computed,
  placeholder,
  min = Number.NEGATIVE_INFINITY,
  max = Number.POSITIVE_INFINITY,
  step = 1,
  shiftStep = 10,
  allowDecimal = false,
  allowEmpty = true,
  fallback,
  disabled,
  "aria-label": ariaLabel,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  onChange,
}: {
  id?: string;
  className?: string;
  value: number | undefined;
  computed?: number;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
  shiftStep?: number;
  allowDecimal?: boolean;
  allowEmpty?: boolean;
  fallback?: number;
  disabled?: boolean;
  "aria-label"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
  onChange: (next: number | undefined) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const allowNegative = min < 0;
  const displayed = draft !== null ? draft : value !== undefined ? String(value) : "";

  const commitDraft = (raw: string) => {
    const trimmed = raw.trim();
    if (trimmed === "" || trimmed === "-" || trimmed === "." || trimmed === "-.") {
      setDraft(null);
      if (allowEmpty) onChange(undefined);
      else if (fallback !== undefined) onChange(clamp(fallback, min, max));
      return;
    }
    const parsed = Number(trimmed);
    setDraft(null);
    if (!Number.isFinite(parsed)) {
      if (allowEmpty) onChange(undefined);
      else if (fallback !== undefined) onChange(clamp(fallback, min, max));
      return;
    }
    const clamped = clamp(allowDecimal ? roundClean(parsed) : Math.round(parsed), min, max);
    onChange(clamped);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const dir = e.key === "ArrowUp" ? 1 : -1;
      const delta = dir * (e.shiftKey ? shiftStep : step);
      let base: number;
      if (draft !== null && draft.trim() !== "" && Number.isFinite(Number(draft))) {
        base = Number(draft);
      } else if (value !== undefined) {
        base = value;
      } else if (computed !== undefined) {
        base = computed;
      } else if (fallback !== undefined) {
        base = fallback;
      } else {
        base = Number.isFinite(min) && min > 0 ? min : 0;
      }
      const next = clamp(
        allowDecimal ? roundClean(base + delta) : Math.round(base + delta),
        min,
        max,
      );
      setDraft(null);
      onChange(next);
      return;
    }
    if (e.key === "Enter") {
      if (draft !== null) commitDraft(draft);
      return;
    }
    if (e.key === "Escape") {
      setDraft(null);
    }
  };

  return (
    <input
      id={id}
      type="text"
      inputMode={allowDecimal ? "decimal" : "numeric"}
      autoComplete="off"
      spellCheck={false}
      className={className}
      disabled={disabled}
      value={displayed}
      placeholder={placeholder}
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedBy}
      aria-invalid={ariaInvalid}
      onKeyDown={handleKeyDown}
      onChange={(e) => {
        const raw = e.target.value;
        if (!isValidDraft(raw, allowNegative, allowDecimal)) return;
        setDraft(raw);
        const trimmed = raw.trim();
        if (trimmed === "") {
          if (allowEmpty) onChange(undefined);
          return;
        }
        if (trimmed === "-" || trimmed === "." || trimmed === "-.") return;
        const parsed = Number(trimmed);
        if (!Number.isFinite(parsed)) return;
        // Live-sync immediately whenever the typed number is already within valid bounds,
        // without prematurely clamping mid-keystroke (e.g. typing "2" on the way to "24").
        if (parsed >= min && parsed <= max) {
          onChange(allowDecimal ? roundClean(parsed) : Math.round(parsed));
        }
      }}
      onBlur={() => {
        if (draft !== null) commitDraft(draft);
      }}
    />
  );
}
