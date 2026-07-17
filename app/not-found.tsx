import Link from "next/link";
import { Building2 } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center">
      <Building2 className="h-12 w-12 text-navy-200 mb-4" strokeWidth={1.5} />
      <h1 className="text-xl font-bold text-navy-900">Project not found</h1>
      <p className="text-sm text-navy-400 mt-1 mb-6">
        This project may have been deleted or the link is incorrect.
      </p>
      <Link
        href="/dashboard"
        className="h-12 px-6 rounded-xl bg-navy-700 text-white font-semibold flex items-center"
      >
        Back to Dashboard
      </Link>
    </div>
  );
}
