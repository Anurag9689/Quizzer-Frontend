import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart2,
  ClipboardList,
  FolderOpen,
  PlusCircle,
  Radio,
  RefreshCw,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { adminAPI, getErrorMessage } from "@/services/api";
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

export default function AdminOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getOverview();
      setData(res.data);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load platform overview"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const users = data?.users || {};
  const quizzes = data?.quizzes || {};
  const live = data?.live || {};
  const media = data?.media || {};
  const audit = Array.isArray(data?.recent_audit) ? data.recent_audit : [];

  return (
    <AdminShell
      title="Platform Overview"
      subtitle="High-level system health, live room metrics, and recent admin activity"
      actions={
        <>
          <Button variant="outline" size="sm" onClick={load}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
          <Link to="/teacher/create-quiz">
            <Button variant="primary" size="sm">
              <PlusCircle className="h-4 w-4" />
              Create Quiz
            </Button>
          </Link>
        </>
      }
    >
      {loading && !data ? (
        <Spinner label="Loading platform overview..." className="py-16" />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link to="/admin/live">
              <Card className="transition hover:border-indigo-300">
                <CardBody className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      Live Rooms
                    </p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">
                      {live.rooms || 0}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {live.students || 0} students · {live.hosts || 0} hosts
                    </p>
                  </div>
                  <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-600">
                    <Radio className="h-5 w-5" />
                  </div>
                </CardBody>
              </Card>
            </Link>

            <Link to="/admin/people">
              <Card className="transition hover:border-indigo-300">
                <CardBody className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      Active Accounts
                    </p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">
                      {users.total || 0}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {users.teachers || 0} teachers · {users.students || 0} students
                    </p>
                  </div>
                  <div className="rounded-lg bg-rose-50 p-2.5 text-rose-600">
                    <Users className="h-5 w-5" />
                  </div>
                </CardBody>
              </Card>
            </Link>

            <Link to="/admin/quizzes">
              <Card className="transition hover:border-indigo-300">
                <CardBody className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      Quizzes
                    </p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">
                      {quizzes.total || 0}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {quizzes.active || 0} live · {quizzes.paused || 0} paused ·{" "}
                      {quizzes.completed || 0} done
                    </p>
                  </div>
                  <div className="rounded-lg bg-indigo-50 p-2.5 text-indigo-600">
                    <ClipboardList className="h-5 w-5" />
                  </div>
                </CardBody>
              </Card>
            </Link>

            <Link to="/admin/media">
              <Card className="transition hover:border-indigo-300">
                <CardBody className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      Results & Media
                    </p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">
                      {data?.results?.total || 0}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {media.count || 0} uploads ({formatBytes(media.total_bytes)})
                    </p>
                  </div>
                  <div className="rounded-lg bg-amber-50 p-2.5 text-amber-600">
                    <FolderOpen className="h-5 w-5" />
                  </div>
                </CardBody>
              </Card>
            </Link>
          </div>

          <Card>
            <CardHeader className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart2 className="h-4 w-4 text-indigo-600" />
                <h2 className="font-semibold text-slate-900">
                  Recent Platform Audit Events
                </h2>
              </div>
              <Link
                to="/admin/audit"
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                View Full Trail
              </Link>
            </CardHeader>
            <CardBody>
              {audit.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  No audit events recorded yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {audit.map((item) => (
                    <div
                      key={item.ID ?? item.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                    >
                      <div className="flex items-center gap-2.5">
                        <Badge variant="default">{item.action}</Badge>
                        <span className="font-medium text-slate-800">
                          {item.actor_email || `User #${item.actor_id}`}
                        </span>
                        <span className="text-xs text-slate-500">
                          {item.target_type} #{item.target_id}
                        </span>
                      </div>
                      <span className="text-xs text-slate-400">
                        {new Date(item.CreatedAt || item.created_at).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </>
      )}
    </AdminShell>
  );
}
