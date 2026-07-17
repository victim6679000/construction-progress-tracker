import Link from "next/link";
import Image from "next/image";
import { Building2, MapPin, ChevronRight } from "lucide-react";
import Card from "./Card";
import ProgressBar from "./ProgressBar";
import StatusBadge from "./StatusBadge";
import { progressTextColor } from "@/lib/calculations";
import type { Project } from "@/types";

export default function ProjectCard({ project }: { project: Project }) {
  return (
    <Link href={`/projects/${project.id}`} className="block group">
      <Card className="overflow-hidden transition-shadow duration-200 group-hover:shadow-card-hover group-active:scale-[0.99]">
        <div className="relative h-36 w-full bg-navy-50">
          {project.cover_image_url ? (
            <Image
              src={project.cover_image_url}
              alt={project.name}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 33vw"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center">
              <Building2 className="h-10 w-10 text-navy-200" strokeWidth={1.5} />
            </div>
          )}
          <div className="absolute top-3 right-3">
            <StatusBadge status={project.status} />
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <h3 className="font-semibold text-navy-900 text-lg leading-tight truncate">
            {project.name}
          </h3>
          <p className="text-sm text-navy-500 mt-0.5 truncate">{project.client_name}</p>

          {project.location && (
            <div className="flex items-center gap-1 text-xs text-navy-400 mt-2">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {project.location}
                {project.emirate ? `, ${project.emirate}` : ""}
              </span>
            </div>
          )}

          <div className="mt-4 flex items-center gap-3">
            <ProgressBar value={project.overall_progress} className="flex-1" />
            <span
              className={`text-sm font-bold tabular-nums ${progressTextColor(
                project.overall_progress
              )}`}
            >
              {project.overall_progress.toFixed(0)}%
            </span>
          </div>

          <div className="flex items-center justify-end mt-3 text-navy-400 group-hover:text-navy-700 transition-colors">
            <span className="text-xs font-medium">View details</span>
            <ChevronRight className="h-4 w-4" />
          </div>
        </div>
      </Card>
    </Link>
  );
}
