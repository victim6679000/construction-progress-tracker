"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronUp,
  Plus,
  Pencil,
  FileDown,
  Loader2,
  MapPin,
  Calendar,
  Trash2,
} from "lucide-react";
import AppHeader from "@/components/AppHeader";
import Card from "@/components/Card";
import Button from "@/components/Button";
import ProgressBar from "@/components/ProgressBar";
import StatusBadge from "@/components/StatusBadge";
import SubStageSlider from "@/components/SubStageSlider";
import PhotoUpload from "@/components/PhotoUpload";
import StageWeightEditor, { EditableStage } from "@/components/StageWeightEditor";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";
import {
  calcOverallProgress,
  calcStageProgress,
  isWeightBalanced,
  progressTextColor,
} from "@/lib/calculations";
import type {
  Project,
  ProjectStatus,
  SitePhoto,
  StageWithSubStages,
  SubStage,
} from "@/types";
import { PROJECT_STATUS_LABELS } from "@/types";

interface ProjectDetailClientProps {
  project: Project;
  initialStages: StageWithSubStages[];
  initialPhotos: SitePhoto[];
}

export default function ProjectDetailClient({
  project,
  initialStages,
  initialPhotos,
}: ProjectDetailClientProps) {
  const router = useRouter();
  const supabase = createSupabaseBrowserClient();
  const [, startTransition] = useTransition();

  const [stages, setStages] = useState<StageWithSubStages[]>(initialStages);
  const [photos, setPhotos] = useState<SitePhoto[]>(initialPhotos);
  const [expandedStageId, setExpandedStageId] = useState<string | null>(
    initialStages[0]?.id ?? null
  );
  const [editingWeights, setEditingWeights] = useState(false);
  const [newSubStageName, setNewSubStageName] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<ProjectStatus>(project.status);
  const [generatingPdf, setGeneratingPdf] = useState(false);

  const overallProgress = useMemo(
    () => calcOverallProgress(stages.map((s) => ({ weight: s.weight, progress: s.progress }))),
    [stages]
  );

  // --- Sub-stage progress update -------------------------------------------------
  async function updateSubStageProgress(subStageId: string, progress: number) {
    let stageId = "";
    setStages((prev) =>
      prev.map((stage) => {
        const idx = stage.sub_stages.findIndex((ss) => ss.id === subStageId);
        if (idx === -1) return stage;
        stageId = stage.id;
        const updatedSub = [...stage.sub_stages];
        updatedSub[idx] = { ...updatedSub[idx], progress };
        return { ...stage, sub_stages: updatedSub, progress: calcStageProgress(updatedSub) };
      })
    );

    const { error } = await supabase
      .from("sub_stages")
      .update({ progress })
      .eq("id", subStageId);

    if (!error && stageId) {
      const stage = stages.find((s) => s.id === stageId);
      if (stage) {
        await supabase
          .from("stages")
          .update({ progress: calcStageProgress(stage.sub_stages) })
          .eq("id", stageId);
      }
    }
  }

  async function addSubStage(stageId: string) {
    const name = (newSubStageName[stageId] || "").trim();
    if (!name) return;

    const stage = stages.find((s) => s.id === stageId);
    const sortOrder = stage ? stage.sub_stages.length : 0;

    const { data, error } = await supabase
      .from("sub_stages")
      .insert({ stage_id: stageId, name, progress: 0, sort_order: sortOrder })
      .select()
      .single();

    if (!error && data) {
      setStages((prev) =>
        prev.map((s) =>
          s.id === stageId ? { ...s, sub_stages: [...s.sub_stages, data as SubStage] } : s
        )
      );
      setNewSubStageName((prev) => ({ ...prev, [stageId]: "" }));
    }
  }

  async function deleteSubStage(subStageId: string, stageId: string) {
    const { error } = await supabase.from("sub_stages").delete().eq("id", subStageId);
    if (!error) {
      setStages((prev) =>
        prev.map((s) => {
          if (s.id !== stageId) return s;
          const updatedSub = s.sub_stages.filter((ss) => ss.id !== subStageId);
          return { ...s, sub_stages: updatedSub, progress: calcStageProgress(updatedSub) };
        })
      );
    }
  }

  // --- Stage weight editing -------------------------------------------------
  function toEditableStages(): EditableStage[] {
    return stages.map((s) => ({ id: s.id, name: s.name, weight: s.weight }));
  }
  const [draftStages, setDraftStages] = useState<EditableStage[]>([]);

  function beginEditingWeights() {
    setDraftStages(toEditableStages());
    setEditingWeights(true);
  }

  async function saveWeights() {
    if (draftStages.length > 0 && !isWeightBalanced(draftStages)) return;

    const existingIds = new Set(stages.map((s) => s.id));
    const toUpdate = draftStages.filter((d) => existingIds.has(d.id));
    const toInsert = draftStages.filter((d) => !existingIds.has(d.id));
    const draftIds = new Set(draftStages.map((d) => d.id));
    const toDelete = stages.filter((s) => !draftIds.has(s.id));

    await Promise.all([
      ...toUpdate.map((d) =>
        supabase.from("stages").update({ name: d.name, weight: d.weight }).eq("id", d.id)
      ),
      ...toDelete.map((d) => supabase.from("stages").delete().eq("id", d.id)),
    ]);

    let insertedStages: StageWithSubStages[] = [];
    if (toInsert.length > 0) {
      const rows = toInsert.map((d, i) => ({
        project_id: project.id,
        name: d.name,
        weight: d.weight,
        sort_order: stages.length + i,
      }));
      const { data } = await supabase.from("stages").insert(rows).select();
      insertedStages = (data || []).map((s: any) => ({ ...s, sub_stages: [] }));
    }

    setStages((prev) => {
      const remaining = prev
        .filter((s) => draftIds.has(s.id))
        .map((s) => {
          const d = toUpdate.find((u) => u.id === s.id);
          return d ? { ...s, name: d.name, weight: d.weight } : s;
        });
      return [...remaining, ...insertedStages];
    });

    setEditingWeights(false);
  }

  async function updateStatus(newStatus: ProjectStatus) {
    setStatus(newStatus);
    await supabase.from("projects").update({ status: newStatus }).eq("id", project.id);
    startTransition(() => router.refresh());
  }

  async function handleGeneratePdf() {
    setGeneratingPdf(true);
    try {
      const res = await fetch(`/api/reports/pdf?projectId=${project.id}`);
      if (!res.ok) throw new Error("Report generation failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${project.name.replace(/\s+/g, "_")}_Progress_Report.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert("Could not generate the PDF report. Please try again.");
    } finally {
      setGeneratingPdf(false);
    }
  }

  return (
    <div className="min-h-screen bg-white pb-16">
      <AppHeader
        title={project.name}
        showBack
        rightSlot={
          <Button
            variant="secondary"
            size="md"
            onClick={handleGeneratePdf}
            loading={generatingPdf}
            className="!px-3"
          >
            <FileDown className="h-4 w-4" />
            <span className="hidden sm:inline">Report</span>
          </Button>
        }
      />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        {/* Overview card */}
        <Card className="p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-xl font-bold text-navy-900 truncate">{project.name}</h2>
              <p className="text-sm text-navy-500">{project.client_name}</p>
            </div>
            <select
              value={status}
              onChange={(e) => updateStatus(e.target.value as ProjectStatus)}
              className="shrink-0 h-10 px-3 rounded-xl border border-navy-100 bg-white text-sm font-medium text-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-400"
            >
              {Object.entries(PROJECT_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-4 text-sm text-navy-400">
            {project.location && (
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4" /> {project.location}, {project.emirate}
              </span>
            )}
            {project.target_completion_date && (
              <span className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4" /> Target:{" "}
                {new Date(project.target_completion_date).toLocaleDateString("en-AE", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </span>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-sm font-medium text-navy-600">Overall Progress</span>
              <span className={`text-2xl font-bold tabular-nums ${progressTextColor(overallProgress)}`}>
                {overallProgress.toFixed(0)}%
              </span>
            </div>
            <ProgressBar value={overallProgress} height="lg" />
          </div>
        </Card>

        {/* Stages */}
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-navy-900">Construction Stages</h3>
          {!editingWeights ? (
            <button
              onClick={beginEditingWeights}
              className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-800"
            >
              <Pencil className="h-4 w-4" /> Edit weights
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setEditingWeights(false)}
                className="text-sm font-medium text-navy-400"
              >
                Cancel
              </button>
              <Button
                size="md"
                onClick={saveWeights}
                disabled={draftStages.length > 0 && !isWeightBalanced(draftStages)}
              >
                Save
              </Button>
            </div>
          )}
        </div>

        {editingWeights ? (
          <Card className="p-4 sm:p-5">
            <StageWeightEditor stages={draftStages} onChange={setDraftStages} />
          </Card>
        ) : (
          <div className="space-y-3">
            {stages.length === 0 && (
              <Card className="p-6 text-center text-sm text-navy-400">
                No stages yet. Click "Edit weights" to add construction stages.
              </Card>
            )}

            {stages.map((stage) => {
              const isOpen = expandedStageId === stage.id;
              const stagePhotos = photos.filter((p) => p.stage_id === stage.id);
              return (
                <Card key={stage.id} className="overflow-hidden">
                  <button
                    onClick={() => setExpandedStageId(isOpen ? null : stage.id)}
                    className="w-full flex items-center gap-4 p-4 sm:p-5 text-left"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="font-semibold text-navy-900 truncate">{stage.name}</span>
                        <span className="text-xs font-semibold text-navy-400 bg-navy-50 px-2 py-0.5 rounded-full shrink-0">
                          {stage.weight}% weight
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <ProgressBar value={stage.progress} className="flex-1" />
                        <span className={`text-sm font-bold tabular-nums ${progressTextColor(stage.progress)}`}>
                          {stage.progress.toFixed(0)}%
                        </span>
                      </div>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="h-5 w-5 text-navy-300 shrink-0" />
                    ) : (
                      <ChevronDown className="h-5 w-5 text-navy-300 shrink-0" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="px-4 sm:px-5 pb-5 space-y-4 animate-slide-up border-t border-navy-50 pt-4">
                      <div className="space-y-2.5">
                        {stage.sub_stages.map((ss) => (
                          <SubStageSlider
                            key={ss.id}
                            subStage={ss}
                            onChange={updateSubStageProgress}
                            onDelete={(id) => deleteSubStage(id, stage.id)}
                          />
                        ))}
                        {stage.sub_stages.length === 0 && (
                          <p className="text-sm text-navy-400 text-center py-3">
                            No sub-stages yet. Add tasks to track granular progress.
                          </p>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newSubStageName[stage.id] || ""}
                          onChange={(e) =>
                            setNewSubStageName((prev) => ({ ...prev, [stage.id]: e.target.value }))
                          }
                          onKeyDown={(e) =>
                            e.key === "Enter" && (e.preventDefault(), addSubStage(stage.id))
                          }
                          placeholder="e.g. Rebar installation"
                          className="flex-1 h-11 px-4 rounded-xl border border-navy-100 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-navy-400"
                        />
                        <Button
                          variant="secondary"
                          onClick={() => addSubStage(stage.id)}
                          className="shrink-0"
                        >
                          <Plus className="h-4 w-4" /> Add
                        </Button>
                      </div>

                      <div className="pt-2 border-t border-navy-50">
                        <h4 className="text-sm font-semibold text-navy-700 mb-3">
                          Site Photos
                        </h4>
                        <PhotoUpload
                          projectId={project.id}
                          stageId={stage.id}
                          photos={stagePhotos}
                          onUploaded={(photo) => setPhotos((prev) => [photo, ...prev])}
                          onDeleted={(id) =>
                            setPhotos((prev) => prev.filter((p) => p.id !== id))
                          }
                        />
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
