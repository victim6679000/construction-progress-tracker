import type { Stage, StageWithSubStages, SubStage } from "@/types";

/**
 * A stage's progress is the average of its sub-stages' progress (0-100).
 * If a stage has no sub-stages yet, its progress is 0.
 */
export function calcStageProgress(subStages: SubStage[]): number {
  if (subStages.length === 0) return 0;
  const sum = subStages.reduce((acc, s) => acc + (s.progress ?? 0), 0);
  return round2(sum / subStages.length);
}

/**
 * A project's overall progress is the weighted sum of its stages' progress,
 * normalized against the actual total weight entered so far (so the UI
 * stays meaningful even while the user is still balancing weights to 100%).
 */
export function calcOverallProgress(
  stages: Array<{ weight: number; progress: number }>
): number {
  const totalWeight = stages.reduce((acc, s) => acc + (s.weight ?? 0), 0);
  if (totalWeight === 0) return 0;
  const weightedSum = stages.reduce(
    (acc, s) => acc + (s.weight ?? 0) * (s.progress ?? 0),
    0
  );
  return round2(weightedSum / totalWeight / 100);
}

export function sumWeights(stages: Array<{ weight: number }>): number {
  return round2(stages.reduce((acc, s) => acc + (s.weight ?? 0), 0));
}

export function isWeightBalanced(stages: Array<{ weight: number }>): boolean {
  const total = sumWeights(stages);
  return Math.abs(total - 100) < 0.01;
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Recomputes stage progress from its sub-stages, then overall from all stages. */
export function recomputeProjectProgress(
  stages: StageWithSubStages[]
): { stages: StageWithSubStages[]; overall: number } {
  const updated = stages.map((stage) => ({
    ...stage,
    progress: calcStageProgress(stage.sub_stages),
  }));
  const overall = calcOverallProgress(updated);
  return { stages: updated, overall };
}

export function progressColor(progress: number): string {
  if (progress >= 100) return "bg-success-500";
  if (progress >= 60) return "bg-navy-600";
  if (progress >= 30) return "bg-warning-500";
  return "bg-danger-500";
}

export function progressTextColor(progress: number): string {
  if (progress >= 100) return "text-success-600";
  if (progress >= 60) return "text-navy-700";
  if (progress >= 30) return "text-warning-600";
  return "text-danger-600";
}
