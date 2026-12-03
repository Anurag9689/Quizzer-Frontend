import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BarChart2,
  Calendar,
  Copy,
  CopyPlus,
  Edit3,
  Library,
  Lock,
  Play,
  PlusCircle,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage, questionBankAPI, quizAPI } from "@/services/api";
import PageShell from "@/components/layout/PageShell";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Spinner from "@/components/ui/Spinner";

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [bankOpen, setBankOpen] = useState(false);
  const [bankItems, setBankItems] = useState([]);
  const [bankLoading, setBankLoading] = useState(false);

  const loadQuizzes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await quizAPI.getTeacherQuizzes();
      setQuizzes(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load your quizzes"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQuizzes();
  }, [loadQuizzes]);

  const handleCopyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(`Copied channel code: ${code}`);
    } catch {
      toast.info(`Channel code: ${code}`);
    }
  };

  const handleClone = async (id) => {
    try {
      const res = await quizAPI.cloneQuiz(id);
      const clonedId = res.data?.quiz_event?.ID ?? res.data?.quiz_event?.id;
      toast.success(`Cloned quiz! New channel code: ${res.data?.channel_code}`);
      loadQuizzes();
      if (clonedId) {
        navigate(`/teacher/quiz/${clonedId}/host`);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to clone quiz"));
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete "${name}"?`)) return;
    try {
      await quizAPI.deleteQuizEvent(id);
      toast.success("Quiz deleted");
      loadQuizzes();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete quiz"));
    }
  };

  const openBank = async () => {
    setBankOpen(true);
    setBankLoading(true);
    try {
      const res = await questionBankAPI.list();
      setBankItems(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load question bank"));
    } finally {
      setBankLoading(false);
    }
  };

  const handleDeleteBankItem = async (id) => {
    try {
      await questionBankAPI.delete(id);
      toast.success("Removed from Question Bank");
      setBankItems((prev) => prev.filter((x) => (x.ID ?? x.id) !== id));
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to remove item"));
    }
  };

  const totalResults = quizzes.reduce((acc, q) => acc + (q.result_count || 0), 0);
  const activeCount = quizzes.filter(
    (q) =>
      q.status === "active" ||
      q.status === "paused" ||
      q.status === "pending"
  ).length;

  const query = search.trim().toLowerCase();
  const filteredQuizzes = quizzes.filter((q) => {
    if (!query) return true;
    return (
      (q.quiz_event_name || "").toLowerCase().includes(query) ||
      (q.course || "").toLowerCase().includes(query) ||
      (q.tags || "").toLowerCase().includes(query) ||
      (q.channel_code || "").toLowerCase().includes(query)
    );
  });

  return (
    <PageShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Teacher Studio</h1>
          <p className="text-sm text-slate-500">
            Create interactive assessments, manage drafts &amp; bank items, and host live rooms
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={openBank}>
            <Library className="h-4 w-4 text-indigo-600" />
            Question Bank
          </Button>
          <Button variant="outline" size="sm" onClick={loadQuizzes}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
          <Link to="/teacher/create-quiz">
            <Button>
              <PlusCircle className="h-4 w-4" />
              Create Quiz
            </Button>
          </Link>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <Card>
          <CardBody>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Quizzes
            </p>
            <p className="mt-1 text-3xl font-bold text-slate-900">
              {quizzes.length}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Pending / Live / Paused
            </p>
            <p className="mt-1 text-3xl font-bold text-indigo-600">
              {activeCount}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Submissions Graded
            </p>
            <p className="mt-1 text-3xl font-bold text-emerald-600">
              {totalResults}
            </p>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">Your Quiz Events</h2>
          <Input
            placeholder="Filter by title, course, or tags..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 sm:w-72"
          />
        </CardHeader>
        <CardBody>
          {loading ? (
            <Spinner label="Loading quizzes..." className="py-10" />
          ) : filteredQuizzes.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-slate-600">
                {quizzes.length === 0
                  ? "You haven't created any quiz events yet."
                  : "No quizzes match your filter."}
              </p>
              {quizzes.length === 0 && (
                <Link to="/teacher/create-quiz" className="mt-4 inline-block">
                  <Button>
                    <PlusCircle className="h-4 w-4" />
                    Build Your First Quiz
                  </Button>
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredQuizzes.map((q) => (
                <div
                  key={q.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 p-4 transition-colors hover:bg-slate-50/60 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-slate-900">
                        {q.quiz_event_name}
                      </h3>
                      <Badge variant={q.status || "pending"}>
                        {q.status || "pending"}
                      </Badge>
                      {q.course && (
                        <span className="rounded bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                          {q.course}
                        </span>
                      )}
                      {q.has_passcode && (
                        <span
                          className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700"
                          title={`Passcode: ${q.access_passcode || "Set"}`}
                        >
                          <Lock className="h-3 w-3" />
                          Passcode
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                      <span>{q.question_count || 0} questions</span>
                      <span>{q.duration || 0}s duration</span>
                      <span>{q.result_count || 0} results</span>
                      {q.scheduled_start_at && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(q.scheduled_start_at).toLocaleString()}
                        </span>
                      )}
                      {q.channel_code && (
                        <button
                          type="button"
                          onClick={() => handleCopyCode(q.channel_code)}
                          className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 font-mono font-medium text-slate-700 hover:bg-slate-200"
                        >
                          {q.channel_code}
                          <Copy className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {(q.status === "draft" || q.status === "pending") && (
                      <Link to={`/teacher/quiz/${q.id}/edit`}>
                        <Button variant="outline" size="sm">
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                      </Link>
                    )}
                    {q.status !== "completed" && q.status !== "draft" && q.room_active && (
                      <Link to={`/teacher/quiz/${q.id}/host`}>
                        <Button size="sm">
                          <Play className="h-4 w-4" />
                          Host Room
                        </Button>
                      </Link>
                    )}
                    <Link to={`/teacher/quiz/${q.id}/results`}>
                      <Button variant="outline" size="sm">
                        <BarChart2 className="h-4 w-4" />
                        Results
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleClone(q.id)}
                      title="Clone as new room"
                    >
                      <CopyPlus className="h-4 w-4 text-slate-600" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(q.id, q.quiz_event_name)}
                      className="text-red-600 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      <Modal
        open={bankOpen}
        onClose={() => setBankOpen(false)}
        title="Reusable Question Bank"
        maxWidth="max-w-2xl"
      >
        {bankLoading ? (
          <Spinner label="Loading saved questions..." className="py-10" />
        ) : bankItems.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No saved questions yet. Bookmark questions inside Create / Edit Quiz to store them here.
          </p>
        ) : (
          <div className="max-h-[65vh] space-y-2.5 overflow-y-auto pr-1">
            {bankItems.map((item) => {
              const bid = item.ID ?? item.id;
              return (
                <div
                  key={bid}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant="default">{item.question_type}</Badge>
                      {item.course && (
                        <span className="text-xs font-semibold text-indigo-600">
                          {item.course}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 truncate text-sm font-medium text-slate-900">
                      {item.title}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteBankItem(bid)}
                    className="text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </Modal>
    </PageShell>
  );
}
