"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, FolderOpen } from "lucide-react";
import AppHeader from "@/components/AppHeader";
import ProjectCard from "@/components/ProjectCard";
import SearchFilterBar from "@/components/SearchFilterBar";
import type { Project, ProjectStatus } from "@/types";

interface DashboardClientProps {
  initialProjects: Project[];
  fetchError?: string;
  userName: string;
}

export default function DashboardClient({
  initialProjects,
  fetchError,
  userName,
}: DashboardClientProps) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | "all">("all");
  const [sortBy, setSortBy] = useState<"recent" | "progress" | "name">("recent");

  const filtered = useMemo(() => {
    let list = [...initialProjects];

    if (statusFilter !== "all") {
      list = list.filter((p) => p.status === statusFilter);
    }

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.client_name.toLowerCase().includes(q) ||
          p.location.toLowerCase().includes(q)
      );
    }

    if (sortBy === "progress") {
      list.sort((a, b) => b.overall_progress - a.overall_progress);
    } else if (sortBy === "name") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      list.sort(
        (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
      );
    }

    return list;
  }, [initialProjects, query, statusFilter, sortBy]);

  const activeCount = initialProjects.filter((p) => p.status === "active").length;

  return (
    <div className="min-h-screen bg-white pb-28">
      <AppHeader title="Projects" />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        <div>
          <p className="text-sm text-navy-400">Welcome back,</p>
          <h2 className="text-xl font-bold text-navy-900">{userName}</h2>
          <p className="text-sm text-navy-400 mt-1">
            {activeCount} active project{activeCount !== 1 ? "s" : ""} · {initialProjects.length} total
          </p>
        </div>

        <SearchFilterBar
          query={query}
          onQueryChange={setQuery}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          sortBy={sortBy}
          onSortByChange={setSortBy}
        />

        {fetchError && (
          <p className="text-sm text-danger-600 bg-danger-50 rounded-xl px-4 py-3">
            Couldn't load projects: {fetchError}
          </p>
        )}

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <FolderOpen className="h-12 w-12 text-navy-200 mb-3" strokeWidth={1.5} />
            <p className="text-navy-500 font-medium">
              {initialProjects.length === 0 ? "No projects yet" : "No projects match your search"}
            </p>
            <p className="text-sm text-navy-300 mt-1">
              {initialProjects.length === 0 && "Create your first project to get started"}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </main>

      <Link
        href="/projects/new"
        className="fixed bottom-6 right-6 sm:bottom-8 sm:right-8 h-16 w-16 rounded-2xl bg-navy-700 hover:bg-navy-800 text-white flex items-center justify-center shadow-fab active:scale-95 transition-all z-40"
        aria-label="Create new project"
      >
        <Plus className="h-7 w-7" />
      </Link>
    </div>
  );
}
