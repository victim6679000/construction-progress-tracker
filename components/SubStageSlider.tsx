"use client";

import { useState, useEffect, useRef } from "react";
import { Trash2 } from "lucide-react";
import clsx from "clsx";
import { progressTextColor } from "@/lib/calculations";
import type { SubStage } from "@/types";

interface SubStageSliderProps {
  subStage: SubStage;
  onChange: (id: string, progress: number) => void;
  onDelete: (id: string) => void;
  disabled?: boolean;
}

/**
 * A large, touch-friendly slider for updating a single sub-stage's progress.
 * Debounces the outgoing update so dragging doesn't spam the network, while
 * keeping the visual value perfectly in sync while the user drags.
 */
export default function SubStageSlider({
  subStage,
  onChange,
  onDelete,
  disabled,
}: SubStageSliderProps) {
  const [localValue, setLocalValue] = useState(subStage.progress);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => setLocalValue(subStage.progress), [subStage.progress]);

  function handleInput(value: number) {
    setLocalValue(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => onChange(subStage.id, value), 300);
  }

  return (
    <div className="bg-navy-50/60 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3 gap-2">
        <span className="text-sm font-medium text-navy-800 truncate">{subStage.name}</span>
        <div className="flex items-center gap-2 shrink-0">
          <span
            className={clsx(
              "text-sm font-bold tabular-nums w-11 text-right",
              progressTextColor(localValue)
            )}
          >
            {localValue.toFixed(0)}%
          </span>
          <button
            onClick={() => onDelete(subStage.id)}
            aria-label={`Delete ${subStage.name}`}
            className="h-9 w-9 flex items-center justify-center rounded-lg text-navy-300 hover:text-danger-500 hover:bg-danger-50 transition-colors"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={localValue}
        disabled={disabled}
        onChange={(e) => handleInput(Number(e.target.value))}
        className="w-full h-8 slider-touch accent-navy-700"
        aria-label={`${subStage.name} progress`}
      />

      <div className="flex justify-between mt-1 px-0.5">
        {[0, 25, 50, 75, 100].map((tick) => (
          <span key={tick} className="text-[10px] text-navy-300 font-medium">
            {tick}
          </span>
        ))}
      </div>
    </div>
  );
}
