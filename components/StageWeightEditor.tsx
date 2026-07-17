"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2, AlertTriangle, CheckCircle2, GripVertical } from "lucide-react";
import clsx from "clsx";
import Button from "./Button";
import { sumWeights, isWeightBalanced } from "@/lib/calculations";

export interface EditableStage {
  id: string; // client-generated temp id or db id
  name: string;
  weight: number;
}

interface StageWeightEditorProps {
  stages: EditableStage[];
  onChange: (stages: EditableStage[]) => void;
}

/**
 * Lets a user define project stages and assign each a percentage weight.
 * Surfaces a live running total and blocks progress (visually) until the
 * weights sum to exactly 100%.
 */
export default function StageWeightEditor({ stages, onChange }: StageWeightEditorProps) {
  const [newStageName, setNewStageName] = useState("");
  const total = useMemo(() => sumWeights(stages), [stages]);
  const balanced = isWeightBalanced(stages);

  function addStage() {
    const name = newStageName.trim();
    if (!name) return;
    const remaining = Math.max(0, round(100 - total));
    onChange([
      ...stages,
      { id: crypto.randomUUID(), name, weight: remaining },
    ]);
    setNewStageName("");
  }

  function updateWeight(id: string, weight: number) {
    onChange(
      stages.map((s) => (s.id === id ? { ...s, weight: clamp(weight, 0, 100) } : s))
    );
  }

  function updateName(id: string, name: string) {
    onChange(stages.map((s) => (s.id === id ? { ...s, name } : s)));
  }

  function removeStage(id: string) {
    onChange(stages.filter((s) => s.id !== id));
  }

  function autoBalance() {
    if (stages.length === 0) return;
    const equal = round(100 / stages.length);
    const updated = stages.map((s, i) => ({
      ...s,
      weight: i === stages.length - 1 ? round(100 - equal * (stages.length - 1)) : equal,
    }));
    onChange(updated);
  }

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        {stages.map((stage) => (
          <div
            key={stage.id}
            className="flex items-center gap-2 bg-white border border-navy-100 rounded-xl p-3"
          >
            <GripVertical className="h-4 w-4 text-navy-200 shrink-0 hidden sm:block" />
            <input
              type="text"
              value={stage.name}
              onChange={(e) => updateName(stage.id, e.target.value)}
              placeholder="Stage name"
              className="flex-1 min-w-0 text-sm font-medium text-navy-900 bg-transparent focus:outline-none placeholder:text-navy-300"
            />
            <div className="flex items-center gap-1 shrink-0">
              <input
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={stage.weight}
                onChange={(e) => updateWeight(stage.id, parseFloat(e.target.value) || 0)}
                className="w-16 h-10 text-center text-sm font-semibold text-navy-900 bg-navy-50 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-400"
              />
              <span className="text-sm text-navy-400 font-medium">%</span>
            </div>
            <button
              onClick={() => removeStage(stage.id)}
              aria-label={`Remove ${stage.name || "stage"}`}
              className="h-10 w-10 shrink-0 flex items-center justify-center rounded-lg text-navy-300 hover:text-danger-500 hover:bg-danger-50 transition-colors"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}

        {stages.length === 0 && (
          <p className="text-sm text-navy-400 text-center py-6">
            No stages yet. Add your first construction stage below.
          </p>
        )}
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={newStageName}
          onChange={(e) => setNewStageName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addStage())}
          placeholder="e.g. Foundation & Structure"
          className="flex-1 h-11 px-4 rounded-xl border border-navy-100 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-navy-400"
        />
        <Button onClick={addStage} variant="secondary" size="md">
          <Plus className="h-4 w-4" /> Add Stage
        </Button>
      </div>

      <div
        className={clsx(
          "flex items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold",
          balanced ? "bg-success-50 text-success-600" : "bg-warning-50 text-warning-600"
        )}
      >
        <div className="flex items-center gap-2">
          {balanced ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>
            Total weight: {total.toFixed(1)}%{" "}
            {balanced ? "— balanced" : `— must equal 100% (${(100 - total).toFixed(1)}% remaining)`}
          </span>
        </div>
        {!balanced && stages.length > 0 && (
          <button
            onClick={autoBalance}
            className="underline underline-offset-2 shrink-0 ml-2"
          >
            Auto-balance
          </button>
        )}
      </div>
    </div>
  );
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}
function round(n: number) {
  return Math.round(n * 10) / 10;
}
