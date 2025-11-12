
import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
  // A more prominent loading indicator for route changes.
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-4">
        <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="text-primary font-semibold">Loading Page...</p>
      </div>
    </div>
  );
}
