"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import AppHeader from "@/components/AppHeader";
import Button from "@/components/Button";
import Card from "@/components/Card";
import StageWeightEditor, { EditableStage } from "@/components/StageWeightEditor";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";
import { EMIRATES } from "@/types";
import { DEFAULT_STAGE_TEMPLATE } from "@/lib/constants";
import { isWeightBalanced } from "@/lib/calculations";

export default function NewProjectPage() {
  const router = useRouter();
  const supabase = createSupabaseBrowserClient();

  const [name, setName] = useState("");
  const [clientName, setClientName] = useState("");
  const [location, setLocation] = useState("");
  const [emirate, setEmirate] = useState<string>("Dubai");
  const [startDate, setStartDate] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [stages, setStages] = useState<EditableStage[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function applyTemplate() {
    setStages(
      DEFAULT_STAGE_TEMPLATE.map((s) => ({
        id: crypto.randomUUID(),
        name: s.name,
        weight: s.weight,
      }))
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Project name is required.");
      return;
    }
    if (stages.length > 0 && !isWeightBalanced(stages)) {
      setError("Stage weights must total exactly 100% before saving. You can also save with zero stages and add them later.");
      return;
    }

    setSaving(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const { data: project, error: projectError } = await supabase
        .from("projects")
        .insert({
          name: name.trim(),
          client_name: clientName.trim(),
          location: location.trim(),
          emirate,
          start_date: startDate || null,
          target_completion_date: targetDate || null,
          created_by: user?.id ?? null,
        })
        .select()
        .single();

      if (projectError) throw projectError;

      if (stages.length > 0) {
        const rows = stages.map((s, i) => ({
          project_id: project.id,
          name: s.name || `Stage ${i + 1}`,
          weight: s.weight,
          sort_order: i,
        }));
        const { error: stagesError } = await supabase.from("stages").insert(rows);
        if (stagesError) throw stagesError;
      }

      router.push(`/projects/${project.id}`);
    } catch (err: any) {
      setError(err.message || "Failed to create project.");
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-white pb-16">
      <AppHeader title="New Project" showBack />

      <main className="max-w-2xl mx-auto px-4 sm:px-6 pt-5 pb-10">
        <form onSubmit={handleSubmit} className="space-y-6">
          <Card className="p-4 sm:p-5 space-y-4">
            <h2 className="font-semibold text-navy-900">Project Details</h2>

            <Field label="Project name" required>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Marina Heights Tower"
                className="input-field"
              />
            </Field>

            <Field label="Client name">
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="e.g. Al Futtaim Real Estate"
                className="input-field"
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Location / Area">
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Business Bay"
                  className="input-field"
                />
              </Field>
              <Field label="Emirate">
                <select
                  value={emirate}
                  onChange={(e) => setEmirate(e.target.value)}
                  className="input-field"
                >
                  {EMIRATES.map((em) => (
                    <option key={em} value={em}>
                      {em}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Start date">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="input-field"
                />
              </Field>
              <Field label="Target completion">
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="input-field"
                />
              </Field>
            </div>
          </Card>

          <Card className="p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-navy-900">Stage Weights</h2>
              <button
                type="button"
                onClick={applyTemplate}
                className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-800"
              >
                <Sparkles className="h-4 w-4" /> Use template
              </button>
            </div>
            <p className="text-sm text-navy-400 -mt-2">
              Define the major phases of this project and how much each contributes to
              overall progress. You can also skip this and add stages later.
            </p>
            <StageWeightEditor stages={stages} onChange={setStages} />
          </Card>

          {error && (
            <p className="text-sm text-danger-600 bg-danger-50 rounded-xl px-4 py-3">{error}</p>
          )}

          <Button type="submit" fullWidth size="lg" loading={saving}>
            Create Project
          </Button>
        </form>
      </main>

      <style jsx global>{`
        .input-field {
          width: 100%;
          height: 3rem;
          padding: 0 1rem;
          border-radius: 0.75rem;
          border: 1px solid #d6e0ee;
          background: white;
          font-size: 0.9375rem;
        }
        .input-field:focus {
          outline: none;
          box-shadow: 0 0 0 2px #4f74ab;
        }
      `}</style>
    </div>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-navy-600 mb-1.5 block">
        {label} {required && <span className="text-danger-500">*</span>}
      </span>
      {children}
    </label>
  );
}
