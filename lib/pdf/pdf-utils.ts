/** Mirrors lib/calculations.ts progressColor() but returns raw hex for react-pdf. */
export function progressColorHex(progress: number): string {
  if (progress >= 100) return "#059669"; // success-600
  if (progress >= 60) return "#152e59"; // navy-700
  if (progress >= 30) return "#d97706"; // warning-600
  return "#dc2626"; // danger-600
}
