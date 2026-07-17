import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import ProjectDetailClient from "./ProjectDetailClient";
import type { Stage, SubStage, SitePhoto, Project, StageWithSubStages } from "@/types";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({ params }: { params: { id: string } }) {
  const supabase = createSupabaseServerClient();

  const { data: project } = await supabase
    .from("projects")
    .select("*")
    .eq("id", params.id)
    .single();

  if (!project) notFound();

  const { data: stages } = await supabase
    .from("stages")
    .select("*")
    .eq("project_id", params.id)
    .order("sort_order", { ascending: true });

  const stageIds = (stages || []).map((s: Stage) => s.id);

  const { data: subStages } = stageIds.length
    ? await supabase
        .from("sub_stages")
        .select("*")
        .in("stage_id", stageIds)
        .order("sort_order", { ascending: true })
    : { data: [] as SubStage[] };

  const { data: photos } = await supabase
    .from("site_photos")
    .select("*")
    .eq("project_id", params.id)
    .order("created_at", { ascending: false });

  const stagesWithSub: StageWithSubStages[] = (stages || []).map((stage: Stage) => ({
    ...stage,
    sub_stages: (subStages || []).filter((ss: SubStage) => ss.stage_id === stage.id),
  }));

  return (
    <ProjectDetailClient
      project={project as Project}
      initialStages={stagesWithSub}
      initialPhotos={(photos as SitePhoto[]) || []}
    />
  );
}
