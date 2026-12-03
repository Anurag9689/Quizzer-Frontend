import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Download,
  Eye,
  Lock,
  MinusCircle,
  Printer,
  Settings,
  Trophy,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { getDashboardPath, useAuth } from "@/contexts/AuthContext";
import { getErrorMessage, quizAPI } from "@/services/api";
import PageShell from "@/components/layout/PageShell";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Spinner from "@/components/ui/Spinner";
import RichContentRenderer from "@/components/editor/RichContentRenderer";

function formatAnswerValue(val) {
  if (val === undefined || val === null || val === "") return "No answer";
  if (Array.isArray(val)) return val.length > 0 ? val.join(", ") : "No answer";
  return String(val);
}

export default function QuizResults() {
  const { id } = useParams();
  const { currentUser } = useAuth();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [reviewFilter, setReviewFilter] = useState("all");
  const [inspectedStudentId, setInspectedStudentId] = useState(null);
  const [savingSettings, setSavingSettings] = useState(false);

  const loadResults = useCallback(
    async (studentId = null) => {
      try {
        const res = await quizAPI.getQuizResults(id, studentId);
        setData(res.data);
      } catch (err) {
        toast.error(getErrorMessage(err, "Unable to load quiz results"));
      } finally {
        setLoading(false);
      }
    },
    [id]
  );

  useEffect(() => {
    loadResults(inspectedStudentId);
  }, [loadResults, inspectedStudentId]);

  const handleToggleSetting = async (key) => {
    if (!data?.settings) return;
    const nextSettings = {
      ...data.settings,
      [key]: !data.settings[key],
    };
    setSavingSettings(true);
    try {
      await quizAPI.updateQuizSettings(id, nextSettings);
      toast.success("Updated student review visibility settings");
      await loadResults(inspectedStudentId);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update settings"));
    } finally {
      setSavingSettings(false);
    }
  };

  const exportCsv = () => {
    if (!data?.leaderboard?.length) {
      toast.info("No rows to export");
      return;
    }
    const headers = [
      "Rank",
      "Full Name",
      "Email",
      "Score",
      "Correct",
      "Wrong",
      ...(isHostOrAdmin ? ["Tab Alerts"] : []),
    ];
    const rows = data.leaderboard.map((entry) => [
      entry.rank,
      `"${(entry.full_name || "").replace(/"/g, '""')}"`,
      entry.email,
      entry.exp_score,
      entry.extra_json_info?.correct_count ?? 0,
      entry.extra_json_info?.wrong_count ?? 0,
      ...(isHostOrAdmin
        ? [entry.extra_json_info?.integrity_violations ?? 0]
        : []),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `quiz_${id}_results.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <PageShell>
        <Spinner label="Loading results..." className="py-16" />
      </PageShell>
    );
  }

  if (!data) {
    return (
      <PageShell>
        <Card>
          <CardBody className="space-y-3 py-12 text-center">
            <p className="text-slate-600">Results unavailable.</p>
            <Link to={getDashboardPath(currentUser?.user_type)}>
              <Button variant="outline">Back to Dashboard</Button>
            </Link>
          </CardBody>
        </Card>
      </PageShell>
    );
  }

  const myId = currentUser?.ID ?? currentUser?.id;
  const isHostOrAdmin =
    currentUser?.user_type === "admin" ||
    data.quiz_event?.user_id === myId;

  const leaderboard = data.leaderboard || [];
  const chartData = leaderboard.slice(0, 15).map((entry) => ({
    name: entry.full_name || entry.email,
    score: entry.exp_score,
  }));

  const questionStatsList = Object.values(data.question_stats || {}).sort(
    (a, b) => a.question_id - b.question_id
  );
  const questionChartData = questionStatsList.map((q) => ({
    name: `Q${q.question_id}`,
    accuracy: q.attempts > 0 ? Math.round((q.correct / q.attempts) * 100) : 0,
  }));

  const reviewItems = Array.isArray(data.my_review) ? data.my_review : [];
  const filteredReview = reviewItems.filter((item) => {
    if (reviewFilter === "correct") return item.correct;
    if (reviewFilter === "wrong") return !item.correct && !item.unanswered;
    if (reviewFilter === "unanswered") return item.unanswered;
    return true;
  });

  const inspectedStudent = inspectedStudentId
    ? leaderboard.find((e) => e.user_id === inspectedStudentId)
    : null;

  const flaggedParticipants = isHostOrAdmin
    ? leaderboard.filter(
        (entry) => (entry.extra_json_info?.integrity_violations || 0) > 0
      )
    : [];

  return (
    <PageShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">
              {data.quiz_event?.quiz_event_name || "Quiz Results"}
            </h1>
            <Badge variant={data.quiz_event?.status || "completed"}>
              {data.quiz_event?.status || "completed"}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Ranked leaderboard, score analytics, and question-by-question answer review
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <Link to={getDashboardPath(currentUser?.user_type)}>
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4" />
              Dashboard
            </Button>
          </Link>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Print / PDF Report
          </Button>
          <Button size="sm" onClick={exportCsv}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Host/Admin Review Controls */}
      {isHostOrAdmin && data.settings && (
        <Card className="no-print mb-6 border-indigo-200 bg-indigo-50/40">
          <CardHeader className="flex flex-wrap items-center justify-between gap-2 py-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Settings className="h-4 w-4 text-indigo-600" />
              Student Post-Quiz Visibility Controls
            </div>
            <span className="text-xs text-slate-500">
              Updates apply immediately for students viewing results
            </span>
          </CardHeader>
          <CardBody className="grid gap-3 pt-2 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { key: "allow_student_review", label: "Allow Answer Review" },
              { key: "show_correct_answers", label: "Show Correct Answers" },
              { key: "show_explanations", label: "Show Explanations" },
              { key: "show_leaderboard", label: "Show Full Leaderboard" },
            ].map((item) => (
              <label
                key={item.key}
                className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
              >
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  disabled={savingSettings}
                  checked={Boolean(data.settings[item.key])}
                  onChange={() => handleToggleSetting(item.key)}
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>
            ))}
          </CardBody>
        </Card>
      )}

      {/* Navigation Tabs */}
      <div className="no-print mb-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("overview")}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
            activeTab === "overview"
              ? "bg-indigo-600 text-white shadow-xs"
              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          Overview & Leaderboard
        </button>
        {isHostOrAdmin && (
          <button
            type="button"
            onClick={() => setActiveTab("analysis")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              activeTab === "analysis"
                ? "bg-indigo-600 text-white shadow-xs"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            Item Analysis
          </button>
        )}
        <button
          type="button"
          onClick={() => setActiveTab("review")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
            activeTab === "review"
              ? "bg-indigo-600 text-white shadow-xs"
              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          <Eye className="h-4 w-4" />
          Answer Review
          {reviewItems.length > 0 && (
            <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-xs">
              {reviewItems.length}
            </span>
          )}
        </button>
      </div>

      {activeTab === "analysis" && isHostOrAdmin ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Deep Item Analysis ({questionStatsList.length} questions)
              </h2>
              <p className="text-xs text-slate-500">
                Difficulty index (&ge;0.70 Easy, 0.40&ndash;0.69 Medium, &lt;0.40 Hard), average response time, and answer distribution
              </p>
            </div>
          </div>

          {questionStatsList.length === 0 ? (
            <Card>
              <CardBody className="py-12 text-center text-sm text-slate-500">
                No per-question analytics available yet.
              </CardBody>
            </Card>
          ) : (
            questionStatsList.map((stat) => {
              const attempts = stat.attempts || 0;
              const diff =
                typeof stat.difficulty_index === "number"
                  ? stat.difficulty_index
                  : attempts > 0
                  ? stat.correct / attempts
                  : 0;
              const diffLabel =
                diff >= 0.7 ? "Easy" : diff >= 0.4 ? "Medium" : "Hard";
              const diffBadgeClass =
                diff >= 0.7
                  ? "bg-emerald-100 text-emerald-800"
                  : diff >= 0.4
                  ? "bg-amber-100 text-amber-800"
                  : "bg-red-100 text-red-800";
              const accPct = attempts > 0 ? Math.round((stat.correct / attempts) * 100) : 0;
              const distEntries = Object.entries(stat.option_distribution || {}).sort(
                (a, b) => b[1] - a[1]
              );
              const totalDist = distEntries.reduce((sum, [, count]) => sum + count, 0);

              return (
                <Card key={stat.question_id} className="print-break-inside-avoid">
                  <CardHeader className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        Question {stat.question_id}
                      </span>
                      <Badge variant="default">
                        {(stat.type || "").replace("_", " ").toUpperCase()}
                      </Badge>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${diffBadgeClass}`}
                      >
                        {diffLabel} ({diff.toFixed(2)})
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                      <span>
                        Accuracy:{" "}
                        <strong className="text-slate-900">
                          {stat.correct}/{attempts} ({accPct}%)
                        </strong>
                      </span>
                      <span>
                        Avg Time:{" "}
                        <strong className="text-slate-900">
                          {typeof stat.avg_time_sec === "number" && stat.avg_time_sec > 0
                            ? `${stat.avg_time_sec.toFixed(1)}s`
                            : "—"}
                        </strong>
                      </span>
                    </div>
                  </CardHeader>
                  <CardBody className="space-y-4">
                    <p className="text-sm font-medium text-slate-800">
                      {stat.text || `Question #${stat.question_id}`}
                    </p>

                    {distEntries.length > 0 ? (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Response Distribution
                        </p>
                        {distEntries.map(([label, count]) => {
                          const share =
                            totalDist > 0 ? Math.round((count / totalDist) * 100) : 0;
                          return (
                            <div key={label} className="space-y-1">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-medium text-slate-700">
                                  {label}
                                </span>
                                <span className="text-slate-500">
                                  {count} ({share}%)
                                </span>
                              </div>
                              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                <div
                                  className="h-full rounded-full bg-indigo-500"
                                  style={{ width: `${share}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400">
                        No responses recorded for distribution breakdown.
                      </p>
                    )}
                  </CardBody>
                </Card>
              );
            })
          )}
        </div>
      ) : activeTab === "overview" ? (
        <>
          {/* Metrics */}
          <div className="mb-6 grid gap-4 sm:grid-cols-4">
            <Card>
              <CardBody>
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Participants
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {data.total_participants || 0}
                </p>
              </CardBody>
            </Card>
            <Card>
              <CardBody>
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Highest Score
                </p>
                <p className="mt-1 text-2xl font-bold text-emerald-600">
                  {data.highest_score || 0} / {data.total_possible_points || 0}
                </p>
              </CardBody>
            </Card>
            <Card>
              <CardBody>
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Average Score
                </p>
                <p className="mt-1 text-2xl font-bold text-indigo-600">
                  {(data.average_score || 0).toFixed(1)}
                </p>
              </CardBody>
            </Card>
            <Card>
              <CardBody>
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Max Points
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {data.total_possible_points || 0}
                </p>
              </CardBody>
            </Card>
          </div>

          {/* Charts */}
          {leaderboard.length > 0 && (
            <div className="mb-6 grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <h2 className="text-base font-semibold text-slate-900">
                    Participant Scores
                  </h2>
                </CardHeader>
                <CardBody className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="score" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardBody>
              </Card>

              <Card>
                <CardHeader>
                  <h2 className="text-base font-semibold text-slate-900">
                    Question Accuracy (%)
                  </h2>
                </CardHeader>
                <CardBody className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={questionChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="accuracy" fill="#10b981" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardBody>
              </Card>
            </div>
          )}

          {/* Integrity Alerts Summary for Host */}
          {flaggedParticipants.length > 0 && (
            <Card className="mb-6 border-amber-200 bg-amber-50/50 print-break-inside-avoid">
              <CardHeader className="flex items-center gap-2 py-3">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <h2 className="text-sm font-semibold text-amber-900">
                  Integrity Alerts ({flaggedParticipants.length} participant
                  {flaggedParticipants.length > 1 ? "s" : ""} flagged)
                </h2>
              </CardHeader>
              <CardBody className="flex flex-wrap gap-2 pt-1">
                {flaggedParticipants.map((entry) => (
                  <span
                    key={entry.user_id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-white px-3 py-1.5 text-xs font-medium text-amber-900"
                  >
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                    <span className="font-semibold">
                      {entry.full_name || entry.email}
                    </span>
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 font-bold text-amber-800">
                      {entry.extra_json_info?.integrity_violations} alert
                      {(entry.extra_json_info?.integrity_violations || 0) > 1 ? "s" : ""}
                    </span>
                  </span>
                ))}
              </CardBody>
            </Card>
          )}

          {/* Leaderboard Table */}
          <Card>
            <CardHeader className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-amber-500" />
                <h2 className="text-lg font-semibold text-slate-900">Leaderboard</h2>
              </div>
              {!isHostOrAdmin && !data.show_leaderboard && (
                <span className="text-xs text-slate-500">
                  Class leaderboard hidden by instructor (showing your rank)
                </span>
              )}
            </CardHeader>
            <CardBody>
              {leaderboard.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  No graded participant submissions recorded yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="py-3 pr-4">Rank</th>
                        <th className="py-3 pr-4">Participant</th>
                        <th className="py-3 pr-4">Email</th>
                        <th className="py-3 pr-4">Correct / Wrong</th>
                        <th className="py-3 pr-4 text-right">Score</th>
                        {isHostOrAdmin && (
                          <th className="no-print py-3 text-right">Inspect</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {leaderboard.map((entry) => (
                        <tr
                          key={entry.user_id}
                          className={
                            entry.user_id === myId ? "bg-indigo-50/50" : ""
                          }
                        >
                          <td className="py-3 pr-4 font-bold text-slate-900">
                            #{entry.rank}
                          </td>
                          <td className="py-3 pr-4 font-medium text-slate-900">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span>{entry.full_name}</span>
                              {isHostOrAdmin &&
                                (entry.extra_json_info?.integrity_violations || 0) > 0 && (
                                  <span
                                    title="Tab-switch / focus alerts recorded"
                                    className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800"
                                  >
                                    <AlertTriangle className="h-3 w-3" />
                                    {entry.extra_json_info.integrity_violations}
                                  </span>
                                )}
                            </div>
                          </td>
                          <td className="py-3 pr-4 text-slate-500">
                            {entry.email}
                          </td>
                          <td className="py-3 pr-4 text-slate-600">
                            <span className="font-semibold text-emerald-600">
                              {entry.extra_json_info?.correct_count ?? 0}
                            </span>
                            {" / "}
                            <span className="font-semibold text-red-500">
                              {entry.extra_json_info?.wrong_count ?? 0}
                            </span>
                          </td>
                          <td className="py-3 pr-4 text-right font-bold text-indigo-600">
                            {entry.exp_score} pts
                          </td>
                          {isHostOrAdmin && (
                            <td className="no-print py-3 text-right">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setInspectedStudentId(entry.user_id);
                                  setActiveTab("review");
                                }}
                              >
                                Review
                              </Button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardBody>
          </Card>
        </>
      ) : (
        /* Question-by-Question Review Tab */
        <div className="space-y-5">
          {!data.review_allowed ? (
            <Card>
              <CardBody className="space-y-3 py-14 text-center">
                <Lock className="mx-auto h-10 w-10 text-slate-400" />
                <h2 className="text-lg font-bold text-slate-900">
                  Answer Review is Currently Disabled
                </h2>
                <p className="mx-auto max-w-md text-sm text-slate-500">
                  Your instructor has restricted post-quiz question review for this event.
                </p>
              </CardBody>
            </Card>
          ) : reviewItems.length === 0 ? (
            <Card>
              <CardBody className="space-y-3 py-12 text-center">
                <p className="text-sm text-slate-600">
                  {isHostOrAdmin
                    ? "Select a student from the Overview Leaderboard tab to inspect their exact answers."
                    : "No individual question breakdown is available for your account."}
                </p>
              </CardBody>
            </Card>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: "all", label: `All (${reviewItems.length})` },
                    {
                      id: "correct",
                      label: `Correct (${reviewItems.filter((x) => x.correct).length})`,
                    },
                    {
                      id: "wrong",
                      label: `Incorrect (${reviewItems.filter((x) => !x.correct && !x.unanswered).length})`,
                    },
                    {
                      id: "unanswered",
                      label: `Unanswered (${reviewItems.filter((x) => x.unanswered).length})`,
                    },
                  ].map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setReviewFilter(pill.id)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                        reviewFilter === pill.id
                          ? "bg-slate-900 text-white"
                          : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>

                {inspectedStudent && (
                  <div className="text-xs text-slate-600">
                    Inspecting:{" "}
                    <span className="font-semibold text-slate-900">
                      {inspectedStudent.full_name}
                    </span>{" "}
                    ({inspectedStudent.exp_score} pts)
                    {(inspectedStudent.extra_json_info?.integrity_violations || 0) > 0 && (
                      <span className="ml-2 inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-800">
                        <AlertTriangle className="h-3 w-3" />
                        {inspectedStudent.extra_json_info.integrity_violations} tab alerts
                      </span>
                    )}
                  </div>
                )}
              </div>

              {filteredReview.map((item, idx) => (
                <Card
                  key={item.question_id || idx}
                  className={`print-break-inside-avoid ${
                    item.correct
                      ? "border-emerald-200"
                      : item.unanswered
                      ? "border-slate-200"
                      : "border-red-200"
                  }`}
                >
                  <CardHeader className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {item.correct ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      ) : item.unanswered ? (
                        <MinusCircle className="h-5 w-5 text-slate-400" />
                      ) : (
                        <XCircle className="h-5 w-5 text-red-500" />
                      )}
                      <span className="text-sm font-bold text-slate-800">
                        Question {item.question_id}
                      </span>
                      <Badge variant="default">
                        {(item.type || "").replace("_", " ").toUpperCase()}
                      </Badge>
                    </div>
                    <Badge variant={item.correct ? "active" : "danger"}>
                      +{item.points_earned} / {item.points_possible} pts
                    </Badge>
                  </CardHeader>

                  <CardBody className="space-y-4">
                    <RichContentRenderer
                      html={item.content_html}
                      text={item.text}
                    />

                    {Array.isArray(item.options) && item.options.length > 0 && (
                      <div className="space-y-1.5">
                        {item.options.map((opt, oi) => {
                          const selectedList = Array.isArray(item.student_answer)
                            ? item.student_answer.map((s) => String(s).toLowerCase())
                            : [];
                          const isChosen = selectedList.includes(
                            String(opt.option || "").toLowerCase()
                          );
                          const isCorrectOpt = Boolean(opt.correct);

                          return (
                            <div
                              key={oi}
                              className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${
                                isCorrectOpt && data.show_correct_answers
                                  ? "border-emerald-300 bg-emerald-50/70"
                                  : isChosen && !item.correct
                                  ? "border-red-300 bg-red-50/70"
                                  : isChosen
                                  ? "border-indigo-300 bg-indigo-50/60"
                                  : "border-slate-200 bg-white"
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <RichContentRenderer
                                  html={opt.html}
                                  text={opt.option}
                                />
                              </div>
                              <div className="ml-3 flex items-center gap-1.5 text-xs">
                                {isChosen && (
                                  <Badge variant="default">Your choice</Badge>
                                )}
                                {isCorrectOpt && data.show_correct_answers && (
                                  <Badge variant="active">Correct</Badge>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="grid gap-3 rounded-lg bg-slate-50 p-3 text-xs sm:grid-cols-2">
                      <div>
                        <span className="font-semibold uppercase text-slate-500">
                          Student Answer:{" "}
                        </span>
                        <span className="font-medium text-slate-900">
                          {formatAnswerValue(item.student_answer)}
                        </span>
                      </div>
                      {data.show_correct_answers && (
                        <div>
                          <span className="font-semibold uppercase text-emerald-700">
                            Correct Answer:{" "}
                          </span>
                          <span className="font-semibold text-emerald-800">
                            {formatAnswerValue(
                              item.correct_answer ?? item.accepted_answers
                            )}
                            {item.tolerance !== undefined && item.tolerance > 0 && (
                              <span className="ml-1 text-emerald-700">
                                (&plusmn;{item.tolerance})
                              </span>
                            )}
                          </span>
                        </div>
                      )}
                    </div>

                    {data.show_explanations &&
                      (item.explanation_html || item.explanation) && (
                        <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 text-sm">
                          <p className="mb-1 text-xs font-bold uppercase tracking-wide text-indigo-700">
                            Explanation
                          </p>
                          <RichContentRenderer
                            html={item.explanation_html}
                            text={item.explanation}
                          />
                        </div>
                      )}
                  </CardBody>
                </Card>
              ))}
            </>
          )}
        </div>
      )}
    </PageShell>
  );
}
