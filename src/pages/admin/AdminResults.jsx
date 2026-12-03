import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart2, Edit3, RefreshCw, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { adminAPI, getErrorMessage } from "@/services/api";
import AdminShell from "@/components/layout/AdminShell";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Spinner from "@/components/ui/Spinner";

function isSoftDeleted(record) {
  const del = record?.DeletedAt ?? record?.deleted_at;
  if (!del) return false;
  if (typeof del === "string") return true;
  if (typeof del === "object") return Boolean(del.Valid);
  return Boolean(del);
}

export default function AdminResults() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editTarget, setEditTarget] = useState(null);
  const [editScore, setEditScore] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getEventResults(true);
      setResults(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load results"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveScore = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    const id = editTarget.ID ?? editTarget.id;
    setSaving(true);
    try {
      await adminAPI.updateEventResult(id, { exp_score: Number(editScore) });
      toast.success("Score updated");
      setEditTarget(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update score"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (r) => {
    const id = r.ID ?? r.id;
    if (!window.confirm(`Soft-delete result #${id}?`)) return;
    try {
      await adminAPI.deleteEventResult(id);
      toast.success("Result deleted");
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete result"));
    }
  };

  const handleRestore = async (r) => {
    const id = r.ID ?? r.id;
    try {
      await adminAPI.updateEventResult(id, { deleted_at: null });
      toast.success("Result restored");
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to restore result"));
    }
  };

  const q = search.trim().toLowerCase();
  const filtered = results.filter((r) => {
    if (!q) return true;
    return (
      (r.user?.email || "").toLowerCase().includes(q) ||
      (r.user?.user_details?.full_name || "").toLowerCase().includes(q) ||
      (r.quiz_event?.quiz_event_name || "").toLowerCase().includes(q)
    );
  });

  return (
    <AdminShell
      title="Global Event Results"
      subtitle="Review, override, or restore graded participant submissions across all quizzes"
      actions={
        <Button variant="outline" size="sm" onClick={load}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      }
    >
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-slate-900">
            All Submissions ({filtered.length})
          </h2>
          <Input
            placeholder="Filter by student or quiz..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 sm:w-64"
          />
        </CardHeader>

        <CardBody>
          {loading ? (
            <Spinner label="Loading results..." className="py-12" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2.5 pr-4">ID</th>
                    <th className="py-2.5 pr-4">Student</th>
                    <th className="py-2.5 pr-4">Quiz Event</th>
                    <th className="py-2.5 pr-4">Score</th>
                    <th className="py-2.5 pr-4">State</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((r) => {
                    const id = r.ID ?? r.id;
                    const deleted = isSoftDeleted(r);
                    return (
                      <tr
                        key={id}
                        className={deleted ? "bg-slate-50/70 opacity-65" : ""}
                      >
                        <td className="py-2.5 pr-4 font-mono text-xs text-slate-500">
                          {id}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-900">
                          {r.user?.user_details?.full_name ||
                            r.user?.email ||
                            `User #${r.user_id}`}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-700">
                          {r.quiz_event?.quiz_event_name ||
                            `Quiz #${r.quiz_event_id}`}
                        </td>
                        <td className="py-2.5 pr-4 font-semibold text-indigo-700">
                          {r.exp_score}
                        </td>
                        <td className="py-2.5 pr-4">
                          <Badge variant={deleted ? "danger" : "active"}>
                            {deleted ? "Archived" : "Active"}
                          </Badge>
                        </td>
                        <td className="py-2.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <Link to={`/quiz/${r.quiz_event_id}/results`}>
                              <Button variant="ghost" size="sm" title="View Quiz Results">
                                <BarChart2 className="h-4 w-4 text-indigo-600" />
                              </Button>
                            </Link>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setEditTarget(r);
                                setEditScore(String(r.exp_score ?? 0));
                              }}
                              title="Override Score"
                            >
                              <Edit3 className="h-4 w-4" />
                            </Button>
                            {deleted ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleRestore(r)}
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Restore
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDelete(r)}
                                className="text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Override Result Score"
      >
        <form onSubmit={handleSaveScore} className="space-y-4">
          <Input
            label="Score"
            type="number"
            required
            value={editScore}
            onChange={(e) => setEditScore(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditTarget(null)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Save Score
            </Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
