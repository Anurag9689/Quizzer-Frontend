import { useCallback, useEffect, useState } from "react";
import {
  Copy,
  FileText,
  Film,
  Image as ImageIcon,
  Music,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage, mediaAPI } from "@/services/api";
import { resolveMediaUrl } from "@/lib/mediaUrl";
import AdminShell from "@/components/layout/AdminShell";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Spinner from "@/components/ui/Spinner";

function formatBytes(bytes) {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AdminMedia() {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [kindFilter, setKindFilter] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await mediaAPI.list();
      setAssets(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load media library"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (asset) => {
    if (!window.confirm(`Permanently delete ${asset.original_name}?`)) return;
    try {
      await mediaAPI.delete(asset.uuid);
      toast.success("Media deleted");
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete media"));
    }
  };

  const handleCopyUrl = async (url) => {
    const resolved = resolveMediaUrl(url);
    try {
      await navigator.clipboard.writeText(resolved);
      toast.success("Copied media URL");
    } catch {
      toast.info(resolved);
    }
  };

  const filtered = assets.filter((a) =>
    kindFilter === "all" ? true : a.media_kind === kindFilter
  );

  return (
    <AdminShell
      title="Media Library"
      subtitle="All images, SVGs, videos, audio clips, and PDFs uploaded across quizzes"
      actions={
        <Button variant="outline" size="sm" onClick={load}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      }
    >
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
            {["all", "image", "svg", "video", "audio", "pdf"].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKindFilter(k)}
                className={`rounded-md px-3 py-1 text-xs font-semibold uppercase transition ${
                  kindFilter === k
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {k}
              </button>
            ))}
          </div>
          <span className="text-xs text-slate-500">
            {filtered.length} files
          </span>
        </CardHeader>

        <CardBody>
          {loading ? (
            <Spinner label="Loading media library..." className="py-12" />
          ) : filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No uploaded media assets found for this filter.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((a) => {
                const resolved = resolveMediaUrl(a.url);
                return (
                  <div
                    key={a.uuid}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs"
                  >
                    <div>
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <Badge variant="default">{a.media_kind}</Badge>
                        <span className="text-xs text-slate-500">
                          {formatBytes(a.size_bytes)}
                        </span>
                      </div>

                      <div className="mb-3 flex h-32 items-center justify-center overflow-hidden rounded-lg bg-slate-50">
                        {a.media_kind === "image" || a.media_kind === "svg" ? (
                          <img
                            src={resolved}
                            alt={a.original_name}
                            className="h-full w-full object-contain"
                          />
                        ) : a.media_kind === "video" ? (
                          <Film className="h-8 w-8 text-rose-500" />
                        ) : a.media_kind === "audio" ? (
                          <Music className="h-8 w-8 text-amber-500" />
                        ) : a.media_kind === "pdf" ? (
                          <FileText className="h-8 w-8 text-sky-600" />
                        ) : (
                          <ImageIcon className="h-8 w-8 text-slate-400" />
                        )}
                      </div>

                      <p
                        className="truncate text-sm font-semibold text-slate-900"
                        title={a.original_name}
                      >
                        {a.original_name}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {a.mime_type} · Owner #{a.owner_id}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCopyUrl(a.url)}
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Copy URL
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(a)}
                        className="text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardBody>
      </Card>
    </AdminShell>
  );
}
