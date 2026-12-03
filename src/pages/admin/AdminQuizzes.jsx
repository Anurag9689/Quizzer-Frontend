import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart2,
  CopyPlus,
  Edit3,
  ExternalLink,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { adminAPI, getErrorMessage, quizAPI } from "@/services/api";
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

export default function AdminQuizzes() {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [editTarget, setEditTarget] = useState(null);
  const [editName, setEditName] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getQuizEvents(true);
      setQuizzes(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load quizzes"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    const id = editTarget.ID ?? editTarget.id;
    setSaving(true);
    try {
      await adminAPI.updateQuizEvent(id, { quiz_event_name: editName.trim() });
      toast.success("Quiz updated");
      setEditTarget(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update quiz"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (q) => {
    const id = q.ID ?? q.id;
    if (!window.confirm(`Soft-delete "${q.quiz_event_name}"?`)) return;
    try {
      await adminAPI.deleteQuizEvent(id);
      toast.success("Quiz deleted");
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete quiz"));
    }
  };

  const handleRestore = async (q) => {
    const id = q.ID ?? q.id;
    try {
      await adminAPI.updateQuizEvent(id, { deleted_at: null });
      toast.success("Quiz restored");
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to restore quiz"));
    }
  };

  const handleClone = async (id) => {
    try {
      const res = await quizAPI.cloneQuiz(id);
      toast.success(`Cloned quiz! Code: ${res.data?.channel_code}`);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to clone quiz"));
    }
  };

  const query = search.trim().toLowerCase();
  const filtered = quizzes.filter((q) => {
    const deleted = isSoftDeleted(q);
    if (statusFilter === "deleted" && !deleted) return false;
    if (statusFilter !== "all" && statusFilter !== "deleted") {
      if (deleted || q.status !== statusFilter) return false;
    }
    if (!query) return true;
    return (
      (q.quiz_event_name || "").toLowerCase().includes(query) ||
      (q.channel_code || "").toLowerCase().includes(query)
    );
  });

  return (
    <AdminShell
      title="All Quiz Events"
      subtitle="Browse every teacher's quiz across states, join any room as Co-Host, or inspect analytics"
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
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
            {["all", "draft", "pending", "active", "paused", "completed", "deleted"].map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-md px-3 py-1 text-xs font-semibold capitalize transition ${
                    statusFilter === st
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {st}
                </button>
              )
            )}
          </div>
          <Input
            placeholder="Search quiz or channel..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 sm:w-64"
          />
        </CardHeader>

        <CardBody>
          {loading ? (
            <Spinner label="Loading quiz directory..." className="py-12" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2.5 pr-4">ID</th>
                    <th className="py-2.5 pr-4">Title</th>
                    <th className="py-2.5 pr-4">Channel</th>
                    <th className="py-2.5 pr-4">Owner User ID</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 pr-4">State</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((q) => {
                    const id = q.ID ?? q.id;
                    const deleted = isSoftDeleted(q);
                    return (
                      <tr
                        key={id}
                        className={deleted ? "bg-slate-50/70 opacity-65" : ""}
                      >
                        <td className="py-2.5 pr-4 font-mono text-xs text-slate-500">
                          {id}
                        </td>
                        <td className="py-2.5 pr-4 font-medium text-slate-900">
                          <div>{q.quiz_event_name}</div>
                          {q.course && (
                            <span className="text-xs text-indigo-600">{q.course}</span>
                          )}
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-xs text-slate-600">
                          {q.channel_code}
                        </td>
                        <td className="py-2.5 pr-4 text-xs text-slate-500">
                          User #{q.user_id}
                        </td>
                        <td className="py-2.5 pr-4">
                          <Badge variant={q.status}>{q.status}</Badge>
                        </td>
                        <td className="py-2.5 pr-4">
                          <Badge variant={deleted ? "danger" : "active"}>
                            {deleted ? "Archived" : "Active"}
                          </Badge>
                        </td>
                        <td className="py-2.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            {!deleted && (q.status === "draft" || q.status === "pending") && (
                              <Link to={`/teacher/quiz/${id}/edit`}>
                                <Button variant="outline" size="sm" title="Edit Full Quiz">
                                  Edit
                                </Button>
                              </Link>
                            )}
                            {!deleted && q.status !== "completed" && q.status !== "draft" && (
                              <Link to={`/teacher/quiz/${id}/host`}>
                                <Button variant="outline" size="sm">
                                  <ExternalLink className="h-3.5 w-3.5" />
                                  Host
                                </Button>
                              </Link>
                            )}
                            <Link to={`/quiz/${id}/results`}>
                              <Button variant="ghost" size="sm" title="Results">
                                <BarChart2 className="h-4 w-4 text-indigo-600" />
                              </Button>
                            </Link>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleClone(id)}
                              title="Clone Quiz"
                            >
                              <CopyPlus className="h-4 w-4 text-slate-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setEditTarget(q);
                                setEditName(q.quiz_event_name || "");
                              }}
                              title="Edit Quiz Name"
                            >
                              <Edit3 className="h-4 w-4" />
                            </Button>
                            {deleted ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleRestore(q)}
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Restore
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDelete(q)}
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
        title="Edit Quiz Name"
      >
        <form onSubmit={handleUpdate} className="space-y-4">
          <Input
            label="Quiz Title"
            required
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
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
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
