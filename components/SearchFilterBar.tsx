"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import clsx from "clsx";
import type { ProjectStatus } from "@/types";
import { PROJECT_STATUS_LABELS } from "@/types";

interface SearchFilterBarProps {
  query: string;
  onQueryChange: (q: string) => void;
  statusFilter: ProjectStatus | "all";
  onStatusFilterChange: (s: ProjectStatus | "all") => void;
  sortBy: "recent" | "progress" | "name";
  onSortByChange: (s: "recent" | "progress" | "name") => void;
}

const statusOptions: Array<ProjectStatus | "all"> = [
  "all",
  "active",
  "on_hold",
  "completed",
  "cancelled",
];

export default function SearchFilterBar({
  query,
  onQueryChange,
  statusFilter,
  onStatusFilterChange,
  sortBy,
  onSortByChange,
}: SearchFilterBarProps) {
  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-navy-300" />
        <input
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search projects, clients, or locations..."
          className="w-full h-12 pl-12 pr-4 rounded-2xl border border-navy-100 bg-white text-navy-900 placeholder:text-navy-300 focus:outline-none focus:ring-2 focus:ring-navy-400 focus:border-transparent text-base"
        />
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-hide">
        {statusOptions.map((s) => (
          <button
            key={s}
            onClick={() => onStatusFilterChange(s)}
            className={clsx(
              "shrink-0 px-4 h-10 rounded-xl text-sm font-medium transition-colors whitespace-nowrap",
              statusFilter === s
                ? "bg-navy-700 text-white"
                : "bg-navy-50 text-navy-600 hover:bg-navy-100"
            )}
          >
            {s === "all" ? "All Projects" : PROJECT_STATUS_LABELS[s]}
          </button>
        ))}

        <div className="ml-auto flex items-center gap-1.5 shrink-0 pl-2">
          <SlidersHorizontal className="h-4 w-4 text-navy-400" />
          <select
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value as typeof sortBy)}
            className="h-10 rounded-xl border border-navy-100 bg-white text-sm text-navy-700 pl-2 pr-7 focus:outline-none focus:ring-2 focus:ring-navy-400"
          >
            <option value="recent">Most Recent</option>
            <option value="progress">Progress</option>
            <option value="name">Name (A-Z)</option>
          </select>
        </div>
      </div>
    </div>
  );
}
