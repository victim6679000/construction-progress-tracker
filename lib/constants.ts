export const APP_NAME = "Construction Progress Tracker";

export const COMPANY_NAME =
  process.env.NEXT_PUBLIC_COMPANY_NAME || "Architectural Consultancy";

export const COMPANY_LOCATION =
  process.env.NEXT_PUBLIC_COMPANY_LOCATION || "Dubai, United Arab Emirates";

/** Suggested default stage breakdown a user can apply to a new project. */
export const DEFAULT_STAGE_TEMPLATE = [
  { name: "Design & Approvals", weight: 15 },
  { name: "Foundation & Structure", weight: 25 },
  { name: "MEP Rough-in", weight: 20 },
  { name: "Facade & Envelope", weight: 15 },
  { name: "Interior Finishing", weight: 20 },
  { name: "Handover & Snagging", weight: 5 },
];

export const STORAGE_BUCKET = "site-photos";
