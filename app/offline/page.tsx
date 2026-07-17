import { WifiOff } from "lucide-react";

export default function OfflinePage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center">
      <WifiOff className="h-12 w-12 text-navy-200 mb-4" strokeWidth={1.5} />
      <h1 className="text-xl font-bold text-navy-900">You're offline</h1>
      <p className="text-sm text-navy-400 mt-1">
        Reconnect to the internet to keep tracking project progress.
      </p>
    </div>
  );
}
