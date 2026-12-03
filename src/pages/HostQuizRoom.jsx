import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { Copy, Play, RefreshCw, Square, Timer, UserX, Users } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { getErrorMessage, quizAPI } from "@/services/api";
import { buildQuizWsUrl } from "@/lib/ws";
import PageShell from "@/components/layout/PageShell";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Spinner from "@/components/ui/Spinner";

export default function HostQuizRoom() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();

  const [loading, setLoading] = useState(true);
  const [quizEvent, setQuizEvent] = useState(null);
  const [quizJson, setQuizJson] = useState(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [students, setStudents] = useState([]);
  const [answerFeed, setAnswerFeed] = useState([]);
  const [studentProgress, setStudentProgress] = useState({});
  const [quizStarted, setQuizStarted] = useState(false);
  const [endTimeMs, setEndTimeMs] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const wsRef = useRef(null);

  const loadQuiz = useCallback(async () => {
    try {
      const res = await quizAPI.getQuizDetail(id);
      const data = res.data;
      setQuizEvent(data.quiz_event);
      setQuizJson(data.quiz_json);
      setQuizStarted(Boolean(data.quiz_started || data.quiz_event?.status === "active"));
      if (data.end_time) setEndTimeMs(data.end_time);

      if (data.quiz_event?.status === "completed") {
        navigate(`/teacher/quiz/${id}/results`, { replace: true });
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load quiz room"));
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    loadQuiz();
  }, [loadQuiz]);

  useEffect(() => {
    const channelCode = quizEvent?.channel_code;
    if (!channelCode || !token || quizEvent?.status === "completed") return;

    let disposed = false;
    const ws = new WebSocket(buildQuizWsUrl(channelCode, token));
    wsRef.current = ws;

    ws.onopen = () => {
      if (disposed || wsRef.current !== ws) return;
      setWsConnected(true);
      ws.send(JSON.stringify({ type: "get_clients", payload: {} }));
    };

    ws.onclose = () => {
      if (disposed || wsRef.current !== ws) return;
      setWsConnected(false);
    };

    ws.onmessage = (evt) => {
      if (disposed || wsRef.current !== ws) return;
      try {
        const msg = JSON.parse(evt.data);
        if (msg.type === "error") {
          toast.error(msg.error || "WebSocket error");
        } else if (msg.type === "room_joined") {
          setQuizStarted(Boolean(msg.quiz_started));
        } else if (msg.type === "students_update") {
          setStudents(Array.isArray(msg.students) ? msg.students : []);
        } else if (msg.type === "start_quiz_event") {
          setQuizStarted(true);
          if (msg.payload?.end_time) setEndTimeMs(msg.payload.end_time);
          toast.success("Quiz started! Timer is running.");
        } else if (msg.type === "answer_update") {
          setStudentProgress((prev) => ({
            ...prev,
            [msg.user_id]: msg.answered_count,
          }));
          setAnswerFeed((prev) => [
            {
              userId: msg.user_id,
              questionId: msg.question_id,
              answeredCount: msg.answered_count,
              timestamp: msg.timestamp,
            },
            ...prev.slice(0, 29),
          ]);
        } else if (msg.type === "end_quiz_event") {
          toast.success("Quiz finalized! Redirecting to results...");
          navigate(`/teacher/quiz/${id}/results`, { replace: true });
        }
      } catch {
        // ignore non-json frames
      }
    };

    return () => {
      disposed = true;
      if (wsRef.current === ws) {
        wsRef.current = null;
      }
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
    };
  }, [quizEvent?.channel_code, quizEvent?.status, token, id, navigate]);

  useEffect(() => {
    if (!quizStarted || !endTimeMs) return;
    const updateTimer = () => {
      const rem = Math.max(0, Math.ceil((endTimeMs - Date.now()) / 1000));
      setSecondsLeft(rem);
    };
    updateTimer();
    const timer = setInterval(updateTimer, 500);
    return () => clearInterval(timer);
  }, [quizStarted, endTimeMs]);

  const handleRefreshStudents = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "get_clients", payload: {} }));
    }
  };

  const handleKickStudent = (studentId) => {
    if (wsRef.current?.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(
      JSON.stringify({
        type: "remove_clients",
        payload: { client_list: [studentId] },
      })
    );
    toast.info(`Removed participant #${studentId}`);
  };

  const handleStartQuiz = async () => {
    setActionLoading(true);
    try {
      const res = await quizAPI.startQuiz(id);
      setQuizStarted(true);
      if (res.data?.end_time) setEndTimeMs(res.data.end_time);
      toast.success("Quiz started for all connected participants!");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to start quiz"));
    } finally {
      setActionLoading(false);
    }
  };

  const handleEndQuiz = async () => {
    setActionLoading(true);
    try {
      await quizAPI.endQuiz(id);
      toast.success("Quiz ended and results published!");
      navigate(`/teacher/quiz/${id}/results`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to end quiz"));
    } finally {
      setActionLoading(false);
    }
  };

  const copyText = async (txt, label) => {
    try {
      await navigator.clipboard.writeText(txt);
      toast.success(`Copied ${label}`);
    } catch {
      toast.info(txt);
    }
  };

  if (loading) {
    return (
      <PageShell>
        <Spinner label="Loading quiz host room..." className="py-16" />
      </PageShell>
    );
  }

  if (!quizEvent) {
    return (
      <PageShell>
        <Card>
          <CardBody className="py-12 text-center">
            <p className="text-slate-600">Quiz not found.</p>
            <Link to="/teacher/dashboard" className="mt-4 inline-block">
              <Button variant="outline">Back to Dashboard</Button>
            </Link>
          </CardBody>
        </Card>
      </PageShell>
    );
  }

  const channelCode = quizEvent.channel_code || "";
  const joinUrl = `${window.location.origin}/student/join?code=${encodeURIComponent(channelCode)}`;
  const totalQuestions = quizJson?.questions?.length || 0;

  return (
    <PageShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">
              {quizEvent.quiz_event_name}
            </h1>
            <Badge variant={quizStarted ? "active" : "pending"}>
              {quizStarted ? "live" : "lobby"}
            </Badge>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                wsConnected
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  wsConnected ? "bg-emerald-500" : "bg-slate-400"
                }`}
              />
              {wsConnected ? "WebSocket Connected" : "Connecting..."}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {totalQuestions} questions · {quizJson?.duration || 0}s duration
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {secondsLeft !== null && (
            <div className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm font-bold text-indigo-700">
              <Timer className="h-4 w-4" />
              {Math.floor(secondsLeft / 60)}:
              {String(secondsLeft % 60).padStart(2, "0")}
            </div>
          )}

          {!quizStarted ? (
            <Button onClick={handleStartQuiz} disabled={actionLoading}>
              <Play className="h-4 w-4" />
              Start Quiz
            </Button>
          ) : (
            <Button
              variant="destructive"
              onClick={handleEndQuiz}
              disabled={actionLoading}
            >
              <Square className="h-4 w-4" />
              End Quiz & Grade
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Invite Card */}
        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold text-slate-900">
              Share Room Invite
            </h2>
          </CardHeader>
          <CardBody className="flex flex-col items-center space-y-4 text-center">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <QRCodeSVG value={joinUrl} size={172} />
            </div>

            <div className="w-full space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Channel Code
              </p>
              <button
                type="button"
                onClick={() => copyText(channelCode, "channel code")}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2.5 font-mono text-lg font-bold text-indigo-700 hover:bg-indigo-100"
              >
                {channelCode}
                <Copy className="h-4 w-4" />
              </button>
            </div>

            <Button
              variant="outline"
              size="sm"
              fullWidth
              onClick={() => copyText(joinUrl, "join link")}
            >
              <Copy className="h-4 w-4" />
              Copy Direct Join Link
            </Button>
          </CardBody>
        </Card>

        {/* Participants List */}
        <Card>
          <CardHeader className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-900">
                Connected Students ({students.length})
              </h2>
            </div>
            <Button variant="ghost" size="sm" onClick={handleRefreshStudents}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardBody>
            {students.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                Waiting for students to join via code or QR...
              </p>
            ) : (
              <ul className="space-y-2.5">
                {students.map((st) => (
                  <li
                    key={st.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {st.full_name}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {st.email}
                        {quizStarted && (
                          <span className="ml-2 font-semibold text-indigo-600">
                            · {studentProgress[st.id] || 0}/{totalQuestions} answered
                          </span>
                        )}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleKickStudent(st.id)}
                      className="text-red-600 hover:bg-red-50"
                      title="Remove student"
                    >
                      <UserX className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        {/* Live Submission Feed */}
        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold text-slate-900">
              Live Activity Feed
            </h2>
          </CardHeader>
          <CardBody>
            {answerFeed.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                {quizStarted
                  ? "Submissions will appear here as students answer..."
                  : "Start the quiz to monitor real-time submissions."}
              </p>
            ) : (
              <ul className="max-h-80 space-y-2 overflow-y-auto pr-1">
                {answerFeed.map((item, idx) => {
                  const st = students.find((s) => s.id === item.userId);
                  return (
                    <li
                      key={`${item.userId}-${item.questionId}-${idx}`}
                      className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                    >
                      <span className="font-semibold text-slate-800">
                        {st?.full_name || `Student #${item.userId}`}
                      </span>{" "}
                      answered{" "}
                      <span className="font-semibold text-indigo-600">
                        Question {item.questionId}
                      </span>{" "}
                      ({item.answeredCount}/{totalQuestions})
                    </li>
                  );
                })}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </PageShell>
  );
}
