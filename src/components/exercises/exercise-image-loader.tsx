import { useBlobImageUrl } from "@/hooks/use-blob-image-url";
import { Dumbbell, Loader2 } from "lucide-react";

export function ExerciseCardMedia({
  screenshotPath,
  title,
}: {
  screenshotPath: string | null | undefined;
  title: string;
}) {
  const { blobUrl, isLoading } = useBlobImageUrl(screenshotPath);

  if (isLoading) {
    return (
      <div className="relative w-full bg-slate-100" style={{ paddingBottom: "52%" }}>
        <div className="absolute inset-0 flex items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-slate-300" />
        </div>
      </div>
    );
  }

  if (blobUrl) {
    return (
      <div
        className="relative w-full overflow-hidden bg-slate-100"
        style={{ paddingBottom: "52%" }}
      >
        <img
          src={blobUrl}
          alt={title}
          className="absolute inset-0 h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className="relative w-full bg-slate-50" style={{ paddingBottom: "52%" }}>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
          <Dumbbell className="h-5 w-5 text-slate-300" />
        </div>
        <p className="text-xs font-medium text-slate-300">No media</p>
      </div>
    </div>
  );
}
