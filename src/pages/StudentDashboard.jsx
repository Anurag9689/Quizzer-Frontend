import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BarChart2,
  CheckCircle2,
  QrCode,
  RefreshCw,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { getErrorMessage, quizAPI } from "@/services/api";
import PageShell from "@/components/layout/PageShell";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Input from "@/components/ui/Input";
import Spinner from "@/components/ui/Spinner";

export default function StudentDashboard() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const [channelCode, setChannelCode] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadResults = async () => {
    setLoading(true);
    try {
      const res = await quizAPI.getStudentResults();
      setResults(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load your quiz history"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResults();
  }, []);

  const handleQuickJoin = (e) => {
    e.preventDefault();
    const trimmed = channelCode.trim();
    if (!trimmed) {
      toast.error("Please enter a quiz channel code");
      return;
    }
    navigate(`/student/join?code=${encodeURIComponent(trimmed)}`);
  };

  const quizzesTaken = results.length;
  const totalScore = results.reduce((sum, r) => sum + (r.exp_score || 0), 0);
  const avgScore = quizzesTaken > 0 ? Math.round(totalScore / quizzesTaken) : 0;
  const bestScore = results.reduce((max, r) => Math.max(max, r.exp_score || 0), 0);

  return (
    <PageShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Student Dashboard</h1>
          <p className="text-sm text-slate-500">
            Welcome back,{" "}
            {currentUser?.user_details?.full_name || currentUser?.email}
          </p>
        </div>
        <Link to="/student/join">
          <Button variant="primary">
            <QrCode className="h-4 w-4" />
            Join Live Quiz
          </Button>
        </Link>
      </div>

      {/* Quick Join Card */}
      <Card className="mb-6 border-indigo-200 bg-gradient-to-r from-indigo-50/70 via-white to-white">
        <CardBody className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <h2 className="text-base font-semibold text-slate-900">
              Join a quiz with channel code
            </h2>
            <p className="text-xs text-slate-500">
              Enter the room code shared by your instructor to enter the lobby.
            </p>
          </div>
          <form
            onSubmit={handleQuickJoin}
            className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row"
          >
            <Input
              placeholder="e.g. a1b2c3d4"
              value={channelCode}
              onChange={(e) => setChannelCode(e.target.value)}
              className="sm:w-60"
            />
            <Button type="submit" variant="primary">
              Join Room
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        </CardBody>
      </Card>

      {/* Stats */}
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Card>
          <CardBody className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Quizzes Completed
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {quizzesTaken}
              </p>
            </div>
            <div className="rounded-lg bg-indigo-50 p-2.5 text-indigo-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Average Score
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{avgScore}</p>
            </div>
            <div className="rounded-lg bg-sky-50 p-2.5 text-sky-600">
              <BarChart2 className="h-5 w-5" />
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Personal Best
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{bestScore}</p>
            </div>
            <div className="rounded-lg bg-amber-50 p-2.5 text-amber-600">
              <Trophy className="h-5 w-5" />
            </div>
          </CardBody>
        </Card>
      </div>

      {/* History */}
      <Card>
        <CardHeader className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">Past Quiz Attempts</h2>
            <p className="text-xs text-slate-500">
              Scores and links to final leaderboards
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={loadResults}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </CardHeader>
        <CardBody>
          {loading ? (
            <Spinner label="Loading quiz history..." className="py-10" />
          ) : results.length === 0 ? (
            <div className="py-10 text-center">
              <Award className="mx-auto mb-3 h-10 w-10 text-slate-300" />
              <p className="text-sm font-medium text-slate-700">
                You haven&apos;t completed any quizzes yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Enter a channel code above or scan your instructor&apos;s QR code.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-3 pr-4">Quiz</th>
                    <th className="py-3 pr-4">Channel</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4">Correct</th>
                    <th className="py-3 pr-4">Score</th>
                    <th className="py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {results.map((r) => {
                    const rowId = r.ID ?? r.id ?? `${r.quiz_event_id}-${r.user_id}`;
                    const info = r.extra_json_info || {};
                    const totalQ = info.total_questions ?? 0;
                    const correctQ = info.correct_count ?? 0;
                    const quizStatus = r.quiz_event?.status || "completed";

                    return (
                      <tr key={rowId} className="hover:bg-slate-50/70">
                        <td className="py-3 pr-4 font-medium text-slate-900">
                          {r.quiz_event?.quiz_event_name ||
                            `Quiz #${r.quiz_event_id}`}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-slate-600">
                          {r.quiz_event?.channel_code || "-"}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant={quizStatus}>{quizStatus}</Badge>
                        </td>
                        <td className="py-3 pr-4 text-slate-600">
                          {totalQ > 0 ? `${correctQ} / ${totalQ}` : `${correctQ}`}
                        </td>
                        <td className="py-3 pr-4 font-semibold text-indigo-700">
                          {r.exp_score}
                        </td>
                        <td className="py-3 text-right">
                          <Link to={`/quiz/${r.quiz_event_id}/results`}>
                            <Button variant="outline" size="sm">
                              Leaderboard
                            </Button>
                          </Link>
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
    </PageShell>
  );
}
