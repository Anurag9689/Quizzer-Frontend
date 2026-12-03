import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart2, Copy, Play, PlusCircle, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage, quizAPI } from "@/services/api";
import PageShell from "@/components/layout/PageShell";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Spinner from "@/components/ui/Spinner";

export default function TeacherDashboard() {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);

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

  const totalResults = quizzes.reduce((acc, q) => acc + (q.result_count || 0), 0);
  const activeCount = quizzes.filter((q) => q.status === "active" || q.status === "pending").length;

  return (
    <PageShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Teacher Dashboard</h1>
          <p className="text-sm text-slate-500">
            Create interactive quizzes, host live rooms, and analyze student results
          </p>
        </div>
        <div className="flex items-center gap-2">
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
            <p className="mt-1 text-3xl font-bold text-slate-900">{quizzes.length}</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Pending / Live
            </p>
            <p className="mt-1 text-3xl font-bold text-indigo-600">{activeCount}</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Submissions Graded
            </p>
            <p className="mt-1 text-3xl font-bold text-emerald-600">{totalResults}</p>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold text-slate-900">Your Quiz Events</h2>
        </CardHeader>
        <CardBody>
          {loading ? (
            <Spinner label="Loading quizzes..." className="py-10" />
          ) : quizzes.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-slate-600">You haven&apos;t created any quiz events yet.</p>
              <Link to="/teacher/create-quiz" className="mt-4 inline-block">
                <Button>
                  <PlusCircle className="h-4 w-4" />
                  Build Your First Quiz
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {quizzes.map((q) => (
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
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                      <span>{q.question_count || 0} questions</span>
                      <span>{q.duration || 0}s duration</span>
                      <span>{q.result_count || 0} results</span>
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
                    {q.status !== "completed" && q.room_active && (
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
    </PageShell>
  );
}
