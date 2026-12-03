import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowLeft, Download, Trophy } from "lucide-react";
import { toast } from "sonner";
import { getDashboardPath, useAuth } from "@/contexts/AuthContext";
import { getErrorMessage, quizAPI } from "@/services/api";
import PageShell from "@/components/layout/PageShell";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Spinner from "@/components/ui/Spinner";

export default function QuizResults() {
  const { id } = useParams();
  const { currentUser } = useAuth();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await quizAPI.getQuizResults(id);
        if (active) setData(res.data);
      } catch (err) {
        toast.error(getErrorMessage(err, "Unable to load quiz results"));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id]);

  const exportCsv = () => {
    if (!data?.leaderboard?.length) {
      toast.info("No rows to export");
      return;
    }
    const headers = ["Rank", "Full Name", "Email", "Score", "Correct", "Wrong"];
    const rows = data.leaderboard.map((entry) => [
      entry.rank,
      `"${(entry.full_name || "").replace(/"/g, '""')}"`,
      entry.email,
      entry.exp_score,
      entry.extra_json_info?.correct_count ?? 0,
      entry.extra_json_info?.wrong_count ?? 0,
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
          <CardBody className="py-12 text-center space-y-3">
            <p className="text-slate-600">Results unavailable.</p>
            <Link to={getDashboardPath(currentUser?.user_type)}>
              <Button variant="outline">Back to Dashboard</Button>
            </Link>
          </CardBody>
        </Card>
      </PageShell>
    );
  }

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
            Ranked leaderboard, score distribution, and per-question accuracy
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link to={getDashboardPath(currentUser?.user_type)}>
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4" />
              Dashboard
            </Button>
          </Link>
          <Button size="sm" onClick={exportCsv}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Metrics */}
      <div className="mb-6 grid gap-4 sm:grid-cols-4">
        <Card>
          <CardBody>
            <p className="text-xs font-semibold uppercase text-slate-500">Participants</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {data.total_participants || 0}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="text-xs font-semibold uppercase text-slate-500">Highest Score</p>
            <p className="mt-1 text-2xl font-bold text-emerald-600">
              {data.highest_score || 0} / {data.total_possible_points || 0}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="text-xs font-semibold uppercase text-slate-500">Average Score</p>
            <p className="mt-1 text-2xl font-bold text-indigo-600">
              {(data.average_score || 0).toFixed(1)}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="text-xs font-semibold uppercase text-slate-500">Max Points</p>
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

      {/* Leaderboard Table */}
      <Card>
        <CardHeader className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-amber-500" />
          <h2 className="text-lg font-semibold text-slate-900">Leaderboard</h2>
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
                    <th className="py-3 text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leaderboard.map((entry) => (
                    <tr
                      key={entry.user_id}
                      className={
                        entry.user_id === currentUser?.ID ? "bg-indigo-50/50" : ""
                      }
                    >
                      <td className="py-3 pr-4 font-bold text-slate-900">
                        #{entry.rank}
                      </td>
                      <td className="py-3 pr-4 font-medium text-slate-900">
                        {entry.full_name}
                      </td>
                      <td className="py-3 pr-4 text-slate-500">{entry.email}</td>
                      <td className="py-3 pr-4 text-slate-600">
                        <span className="font-semibold text-emerald-600">
                          {entry.extra_json_info?.correct_count ?? 0}
                        </span>
                        {" / "}
                        <span className="font-semibold text-red-500">
                          {entry.extra_json_info?.wrong_count ?? 0}
                        </span>
                      </td>
                      <td className="py-3 text-right font-bold text-indigo-600">
                        {entry.exp_score} pts
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>
    </PageShell>
  );
}
