import { NextRequest, NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { STORAGE_BUCKET } from "@/lib/constants";
import { calcOverallProgress } from "@/lib/calculations";
import ProgressReportDocument from "@/lib/pdf/ProgressReportDocument";
import type { Stage, SubStage, SitePhoto, StageWithSubStages } from "@/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const projectId = request.nextUrl.searchParams.get("projectId");
  if (!projectId) {
    return NextResponse.json({ error: "projectId is required" }, { status: 400 });
  }

  const supabase = createSupabaseServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .single();

  if (projectError || !project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const { data: stages } = await supabase
    .from("stages")
    .select("*")
    .eq("project_id", projectId)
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
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(30); // cap to keep report size/generation time reasonable

  const stagesWithSub: StageWithSubStages[] = (stages || []).map((stage: Stage) => ({
    ...stage,
    sub_stages: (subStages || []).filter((ss: SubStage) => ss.stage_id === stage.id),
  }));

  const overallProgress = calcOverallProgress(
    stagesWithSub.map((s) => ({ weight: s.weight, progress: s.progress }))
  );

  // Fetch each photo from storage and inline it as a base64 data URL so
  // react-pdf can embed it without needing network access at render time.
  const photoDataUrls: Record<string, string> = {};
  await Promise.all(
    ((photos as SitePhoto[]) || []).map(async (photo) => {
      try {
        const { data, error } = await supabase.storage
          .from(STORAGE_BUCKET)
          .download(photo.storage_path);
        if (error || !data) return;
        const arrayBuffer = await data.arrayBuffer();
        const base64 = Buffer.from(arrayBuffer).toString("base64");
        const mime = data.type || "image/jpeg";
        photoDataUrls[photo.storage_path] = `data:${mime};base64,${base64}`;
      } catch {
        // Skip photos that fail to download; the report still generates.
      }
    })
  );

  const generatedAt = new Date().toLocaleString("en-AE", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const pdfBuffer = await renderToBuffer(
    ProgressReportDocument({
      project,
      stages: stagesWithSub,
      photos: (photos as SitePhoto[]) || [],
      photoDataUrls,
      overallProgress,
      generatedAt,
    })
  );

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${project.name.replace(/\s+/g, "_")}_Progress_Report.pdf"`,
    },
  });
}
