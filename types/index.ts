export type ProjectStatus = "active" | "on_hold" | "completed" | "cancelled";
export type UserRole = "admin" | "member";

export interface Profile {
  id: string;
  full_name: string;
  role: UserRole;
  avatar_url: string | null;
  created_at: string;
}

export interface Project {
  id: string;
  name: string;
  client_name: string;
  location: string;
  emirate: string;
  status: ProjectStatus;
  start_date: string | null;
  target_completion_date: string | null;
  cover_image_url: string | null;
  overall_progress: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Stage {
  id: string;
  project_id: string;
  name: string;
  weight: number;
  sort_order: number;
  progress: number;
  created_at: string;
}

export interface SubStage {
  id: string;
  stage_id: string;
  name: string;
  progress: number;
  sort_order: number;
  updated_by: string | null;
  updated_at: string;
  created_at: string;
}

export interface SitePhoto {
  id: string;
  project_id: string;
  stage_id: string | null;
  sub_stage_id: string | null;
  storage_path: string;
  note: string;
  taken_at: string;
  uploaded_by: string | null;
  created_at: string;
}

// Convenience composite types used for rendering the project detail page
export interface StageWithSubStages extends Stage {
  sub_stages: SubStage[];
}

export interface ProjectWithStages extends Project {
  stages: StageWithSubStages[];
}

export const EMIRATES = [
  "Abu Dhabi",
  "Dubai",
  "Sharjah",
  "Ajman",
  "Umm Al Quwain",
  "Ras Al Khaimah",
  "Fujairah",
] as const;

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  active: "Active",
  on_hold: "On Hold",
  completed: "Completed",
  cancelled: "Cancelled",
};
