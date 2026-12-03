import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Lock,
  LogOut,
  Megaphone,
  PauseCircle,
  Send,
  Trophy,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { getErrorMessage, quizAPI } from "@/services/api";
import { buildQuizWsUrl } from "@/lib/ws";
import { deterministicShuffle } from "@/lib/shuffle";
import PageShell from "@/components/layout/PageShell";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Spinner from "@/components/ui/Spinner";
import RichContentRenderer from "@/components/editor/RichContentRenderer";

function formatClock(totalSeconds) {
  if (totalSeconds === null || totalSeconds === undefined) return "--:--";
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function TakeQuiz() {
  const { channelCode } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, token } = useAuth();

  const [loading, setLoading] = useState(true);
  const [quizEvent, setQuizEvent] = useState(location.state?.quizEvent || null);
  const [quizJson, setQuizJson] = useState(location.state?.quizJson || null);

  const [wsConnected, setWsConnected] = useState(false);
  const [quizStarted, setQuizStarted] = useState(
    Boolean(
      location.state?.quizEvent?.status === "active" ||
        location.state?.quizEvent?.status === "paused"
    )
  );
  const [quizPaused, setQuizPaused] = useState(
    Boolean(location.state?.quizEvent?.status === "paused")
  );
  const [pauseReason, setPauseReason] = useState("");
  const [pausedRemainingMs, setPausedRemainingMs] = useState(0);
  const [endTimeMs, setEndTimeMs] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [numericDrafts, setNumericDrafts] = useState({});
  const [shortDrafts, setShortDrafts] = useState({});
  const [ackMap, setAckMap] = useState({});
  const [flaggedQuestions, setFlaggedQuestions] = useState(() => new Set());
  const [pacingMode, setPacingMode] = useState("self_paced");
  const [submitted, setSubmitted] = useState(false);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [submittingEarly, setSubmittingEarly] = useState(false);
  const [announcementBanner, setAnnouncementBanner] = useState(null);

  const [kickedMessage, setKickedMessage] = useState("");
  const [endedData, setEndedData] = useState(null);

  const wsRef = useRef(null);
  const numericTimerRef = useRef(null);
  const shortTimerRef = useRef(null);
  const lastIntegritySentRef = useRef(0);
  const hasQuizEvent = Boolean(quizEvent);

  // Hydrate quiz details cleanly on reload / direct link
  useEffect(() => {
    let active = true;
    const initialEvent = location.state?.quizEvent;
    const initialJson = location.state?.quizJson;

    const ensureQuiz = async () => {
      if (initialEvent && initialJson) {
        setQuizEvent(initialEvent);
        setQuizJson(initialJson);
        setPacingMode(initialJson?.settings?.pacing_mode || "self_paced");
        setQuizStarted(
          initialEvent.status === "active" || initialEvent.status === "paused"
        );
        setQuizPaused(initialEvent.status === "paused");
        setLoading(false);
        return;
      }
      try {
        const res = await quizAPI.joinQuiz(channelCode);
        if (!active) return;
        const ev = res.data?.quiz_event;
        const qj = res.data?.quiz_json;
        setQuizEvent(ev);
        setQuizJson(qj);
        setPacingMode(qj?.settings?.pacing_mode || "self_paced");
        setQuizStarted(ev?.status === "active" || ev?.status === "paused");
        setQuizPaused(ev?.status === "paused");
        if (ev?.status === "completed") {
          const qId = ev.ID ?? ev.id;
          if (qId) {
            navigate(`/quiz/${qId}/results`, { replace: true });
          }
        }
      } catch (err) {
        toast.error(getErrorMessage(err, "Unable to enter quiz room"));
      } finally {
        if (active) setLoading(false);
      }
    };
    ensureQuiz();
    return () => {
      active = false;
    };
  }, [channelCode, navigate, location.state]);

  // WebSocket session lifecycle with bounded exponential backoff reconnect
  useEffect(() => {
    if (
      loading ||
      !hasQuizEvent ||
      !channelCode ||
      !token ||
      endedData ||
      kickedMessage
    ) {
      return;
    }

    let disposed = false;
    let stopReconnect = false;
    let reconnectAttempt = 0;
    let reconnectTimer = null;

    const connect = () => {
      if (disposed || stopReconnect) return;
      const ws = new WebSocket(buildQuizWsUrl(channelCode, token));
      wsRef.current = ws;

      ws.onopen = () => {
        if (disposed || wsRef.current !== ws) return;
        reconnectAttempt = 0;
        setWsConnected(true);
      };

      ws.onclose = () => {
        if (disposed || wsRef.current !== ws) return;
        setWsConnected(false);
        if (!stopReconnect && reconnectAttempt < 4) {
          const delay = 1000 * Math.pow(2, reconnectAttempt);
          reconnectAttempt += 1;
          reconnectTimer = setTimeout(connect, delay);
        }
      };

      ws.onmessage = (evt) => {
        if (disposed || wsRef.current !== ws) return;
        try {
          const msg = JSON.parse(evt.data);
          if (msg.type === "error") {
            if (msg.code === "QUIZ_PAUSED") {
              setQuizPaused(true);
              toast.warning(msg.error || "Quiz is paused by the host.");
            } else if (msg.code === "ALREADY_SUBMITTED") {
              setSubmitted(true);
              setSubmittingEarly(false);
              toast.warning(msg.error || "Quiz already submitted. Answers are locked.");
            } else {
              toast.error(msg.error || "WebSocket error");
            }
          } else if (msg.type === "room_joined") {
            setQuizStarted(Boolean(msg.quiz_started));
            setQuizPaused(Boolean(msg.quiz_paused));
            if (msg.pacing_mode) setPacingMode(msg.pacing_mode);
            if (msg.submitted) setSubmitted(true);
            if (
              msg.pacing_mode === "host_paced" &&
              typeof msg.current_question_index === "number"
            ) {
              setCurrentIndex(msg.current_question_index);
            }
            if (msg.pause_reason) setPauseReason(msg.pause_reason);
            if (msg.end_time) setEndTimeMs(msg.end_time);
            if (msg.remaining_ms) {
              setPausedRemainingMs(msg.remaining_ms);
              if (msg.quiz_paused) {
                setSecondsLeft(Math.max(0, Math.ceil(msg.remaining_ms / 1000)));
              }
            }
            if (msg.saved_answers && typeof msg.saved_answers === "object") {
              const restoredAnswers = {};
              const restoredAck = {};
              const restoredNum = {};
              const restoredShort = {};
              Object.entries(msg.saved_answers).forEach(([qKey, entry]) => {
                const qId = entry?.question_id ?? Number(qKey);
                const val = entry?.answer;
                if (val !== undefined && val !== null) {
                  restoredAnswers[qId] = val;
                  restoredAck[qId] = true;
                  if (typeof val === "number") {
                    restoredNum[qId] = String(val);
                  } else if (typeof val === "string") {
                    restoredShort[qId] = val;
                  }
                }
              });
              setAnswers((prev) => ({ ...restoredAnswers, ...prev }));
              setAckMap((prev) => ({ ...restoredAck, ...prev }));
              setNumericDrafts((prev) => ({ ...restoredNum, ...prev }));
              setShortDrafts((prev) => ({ ...restoredShort, ...prev }));
            }
            if (msg.quiz_ended && msg.quiz_id) {
              stopReconnect = true;
              navigate(`/quiz/${msg.quiz_id}/results`, { replace: true });
            }
          } else if (msg.type === "start_quiz_event") {
            setQuizStarted(true);
            const pausedState = Boolean(msg.payload?.paused);
            setQuizPaused(pausedState);
            setPauseReason(msg.payload?.pause_reason || "");
            setQuizEvent((prev) =>
              prev
                ? { ...prev, status: pausedState ? "paused" : "active" }
                : prev
            );
            if (msg.payload?.quiz_json) {
              setQuizJson(msg.payload.quiz_json);
              if (msg.payload.quiz_json?.settings?.pacing_mode) {
                setPacingMode(msg.payload.quiz_json.settings.pacing_mode);
              }
              if (
                msg.payload.quiz_json?.settings?.pacing_mode === "host_paced" &&
                typeof msg.payload?.current_question_index === "number"
              ) {
                setCurrentIndex(msg.payload.current_question_index);
              }
            }
            if (msg.payload?.end_time) {
              setEndTimeMs(msg.payload.end_time);
            }
            if (pausedState && msg.payload?.remaining_ms) {
              setPausedRemainingMs(msg.payload.remaining_ms);
              setSecondsLeft(Math.max(0, Math.ceil(msg.payload.remaining_ms / 1000)));
            } else {
              toast.success("Quiz started! Good luck.");
            }
          } else if (msg.type === "pause_quiz_event") {
            setQuizPaused(true);
            setPauseReason(msg.payload?.reason || "");
            const rem = msg.payload?.remaining_ms || 0;
            setPausedRemainingMs(rem);
            setSecondsLeft(Math.max(0, Math.ceil(rem / 1000)));
            setQuizEvent((prev) => (prev ? { ...prev, status: "paused" } : prev));
            toast.warning("Quiz paused by the host.");
          } else if (msg.type === "resume_quiz_event") {
            setQuizPaused(false);
            setPauseReason("");
            setPausedRemainingMs(0);
            setQuizEvent((prev) => (prev ? { ...prev, status: "active" } : prev));
            if (msg.payload?.end_time) {
              setEndTimeMs(msg.payload.end_time);
            }
            toast.success("Quiz resumed! You can continue answering.");
          } else if (msg.type === "timer_extended") {
            const payload = msg.payload || {};
            if (payload.paused && payload.remaining_ms) {
              setPausedRemainingMs(payload.remaining_ms);
              setSecondsLeft(Math.max(0, Math.ceil(payload.remaining_ms / 1000)));
            } else if (payload.end_time) {
              setEndTimeMs(payload.end_time);
            }
            if (payload.extra_seconds) {
              const mins = Math.round(payload.extra_seconds / 60);
              toast.info(`Host extended timer by +${mins}m`);
            }
          } else if (msg.type === "question_changed") {
            if (typeof msg.payload?.question_index === "number") {
              setCurrentIndex(msg.payload.question_index);
            }
          } else if (msg.type === "host_announcement") {
            setAnnouncementBanner({
              sender: msg.sender || "Host",
              message: msg.message,
              timestamp: msg.timestamp,
            });
            toast.info(`Announcement: ${msg.message}`);
          } else if (msg.type === "submission_confirmed") {
            setSubmitted(true);
            setSubmitModalOpen(false);
            setSubmittingEarly(false);
            toast.success("Quiz submitted! Waiting for host to finalize results.");
          } else if (msg.type === "answer_ack") {
            setAckMap((prev) => ({
              ...prev,
              [msg.question_id]: true,
            }));
          } else if (msg.type === "remove_client") {
            stopReconnect = true;
            setKickedMessage(
              msg.message || "You have been removed from the quiz by the host."
            );
            toast.error("You were removed from this quiz session.");
            ws.close();
          } else if (msg.type === "end_quiz_event") {
            stopReconnect = true;
            setEndedData(msg.payload || { results: true });
            toast.success("Quiz ended! Final leaderboard is ready.");
          }
        } catch {
          // ignore non-JSON frame
        }
      };
    };

    connect();

    return () => {
      disposed = true;
      stopReconnect = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (numericTimerRef.current) clearTimeout(numericTimerRef.current);
      if (shortTimerRef.current) clearTimeout(shortTimerRef.current);
      const current = wsRef.current;
      wsRef.current = null;
      if (
        current &&
        (current.readyState === WebSocket.OPEN ||
          current.readyState === WebSocket.CONNECTING)
      ) {
        current.close();
      }
    };
  }, [
    loading,
    hasQuizEvent,
    channelCode,
    token,
    endedData,
    kickedMessage,
    navigate,
  ]);

  // Synchronized countdown timer
  useEffect(() => {
    if (!quizStarted || endedData) return;
    if (quizPaused) {
      if (pausedRemainingMs > 0) {
        setSecondsLeft(Math.max(0, Math.ceil(pausedRemainingMs / 1000)));
      }
      return;
    }
    if (!endTimeMs) return;

    const updateTick = () => {
      const remaining = Math.max(0, Math.ceil((endTimeMs - Date.now()) / 1000));
      setSecondsLeft(remaining);
    };

    updateTick();
    const timer = setInterval(updateTick, 500);
    return () => clearInterval(timer);
  }, [quizStarted, quizPaused, pausedRemainingMs, endTimeMs, endedData]);

  const settings = useMemo(() => quizJson?.settings || {}, [quizJson]);

  const questions = useMemo(() => {
    const raw = Array.isArray(quizJson?.questions) ? quizJson.questions : [];
    if (!raw.length) return [];
    const studentSeed = `${channelCode}-${currentUser?.ID ?? currentUser?.id ?? "guest"}`;
    const orderedQuestions =
      settings.shuffle_questions && pacingMode !== "host_paced"
        ? deterministicShuffle(raw, `${studentSeed}-q`)
        : raw;
    if (!settings.shuffle_options) return orderedQuestions;
    return orderedQuestions.map((q) => {
      if (q.type !== "mcq" && q.type !== "msq") return q;
      if (!Array.isArray(q.options) || q.options.length <= 1) return q;
      return {
        ...q,
        options: deterministicShuffle(q.options, `${studentSeed}-q${q.id}-opt`),
      };
    });
  }, [quizJson, settings, pacingMode, channelCode, currentUser]);

  // Exam integrity tab-switch telemetry
  useEffect(() => {
    if (
      !settings.track_tab_switches ||
      !quizStarted ||
      quizPaused ||
      endedData ||
      submitted
    ) {
      return;
    }

    const reportSwitch = (kind) => {
      const now = Date.now();
      if (now - lastIntegritySentRef.current < 1500) return;
      lastIntegritySentRef.current = now;
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: "integrity_event",
            payload: { kind },
          })
        );
      }
      toast.warning("Tab switch detected and logged by integrity monitor.");
    };

    const onVisibility = () => {
      if (document.hidden) reportSwitch("tab_switch");
    };
    const onBlur = () => {
      reportSwitch("window_blur");
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
    };
  }, [settings.track_tab_switches, quizStarted, quizPaused, endedData, submitted]);

  // Keyboard navigation (ArrowLeft / ArrowRight) in self-paced mode
  useEffect(() => {
    if (
      !quizStarted ||
      quizPaused ||
      endedData ||
      pacingMode === "host_paced" ||
      questions.length === 0
    ) {
      return;
    }

    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.target?.isContentEditable) {
        return;
      }
      if (e.key === "ArrowLeft") {
        setCurrentIndex((i) => Math.max(0, i - 1));
      } else if (e.key === "ArrowRight") {
        setCurrentIndex((i) => Math.min(questions.length - 1, i + 1));
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [quizStarted, quizPaused, endedData, pacingMode, questions.length]);

  const sendAnswer = useCallback(
    (questionId, answerValue) => {
      if (submitted) {
        toast.warning("Quiz already submitted. Answers are locked.");
        return;
      }
      if (quizPaused) {
        toast.warning("Quiz is currently paused. Wait for the host to resume.");
        return;
      }
      setAnswers((prev) => ({ ...prev, [questionId]: answerValue }));
      setAckMap((prev) => ({ ...prev, [questionId]: false }));

      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        toast.error("Connection lost. Waiting to reconnect before saving.");
        return;
      }
      ws.send(
        JSON.stringify({
          type: "answer",
          payload: {
            question_id: questionId,
            answer: answerValue,
          },
        })
      );
    },
    [quizPaused, submitted]
  );

  const handleSelectMcq = (questionId, optionText) => {
    sendAnswer(questionId, [optionText]);
  };

  const handleToggleMsq = (questionId, optionText) => {
    const existing = Array.isArray(answers[questionId]) ? answers[questionId] : [];
    const next = existing.includes(optionText)
      ? existing.filter((item) => item !== optionText)
      : [...existing, optionText];
    sendAnswer(questionId, next);
  };

  const handleNumericChange = (questionId, rawValue) => {
    setNumericDrafts((prev) => ({ ...prev, [questionId]: rawValue }));
    if (numericTimerRef.current) clearTimeout(numericTimerRef.current);
    numericTimerRef.current = setTimeout(() => {
      const trimmed = rawValue.trim();
      if (trimmed !== "" && !Number.isNaN(Number(trimmed))) {
        sendAnswer(questionId, Number(trimmed));
      }
    }, 450);
  };

  const handleSaveNumericNow = (questionId) => {
    if (numericTimerRef.current) clearTimeout(numericTimerRef.current);
    const trimmed = (numericDrafts[questionId] ?? "").trim();
    if (trimmed === "" || Number.isNaN(Number(trimmed))) {
      toast.error("Please enter a valid number");
      return;
    }
    sendAnswer(questionId, Number(trimmed));
  };

  const handleShortChange = (questionId, rawValue) => {
    setShortDrafts((prev) => ({ ...prev, [questionId]: rawValue }));
    if (shortTimerRef.current) clearTimeout(shortTimerRef.current);
    shortTimerRef.current = setTimeout(() => {
      const trimmed = rawValue.trim();
      if (trimmed !== "") {
        sendAnswer(questionId, trimmed);
      }
    }, 450);
  };

  const handleSaveShortNow = (questionId) => {
    if (shortTimerRef.current) clearTimeout(shortTimerRef.current);
    const trimmed = (shortDrafts[questionId] ?? "").trim();
    if (trimmed === "") {
      toast.error("Please enter an answer");
      return;
    }
    sendAnswer(questionId, trimmed);
  };

  const handleToggleFlag = (questionId) => {
    setFlaggedQuestions((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) {
        next.delete(questionId);
      } else {
        next.add(questionId);
      }
      return next;
    });
  };

  const handleConfirmEarlySubmit = async () => {
    const qId = quizEvent?.ID ?? quizEvent?.id;
    setSubmittingEarly(true);
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "submit_quiz", payload: {} }));
      return;
    }
    if (!qId) {
      setSubmittingEarly(false);
      toast.error("Missing quiz ID");
      return;
    }
    try {
      await quizAPI.submitQuiz(qId);
      setSubmitted(true);
      setSubmitModalOpen(false);
      toast.success("Quiz submitted! Waiting for host to finalize results.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to submit quiz"));
    } finally {
      setSubmittingEarly(false);
    }
  };

  const handleLeaveQuiz = () => {
    if (!window.confirm("Leave this quiz room? Saved answers stay recorded.")) {
      return;
    }
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "exit_event", payload: {} }));
      wsRef.current.close();
    }
    navigate("/student/dashboard");
  };

  if (loading) {
    return (
      <PageShell>
        <Spinner label="Connecting to quiz room..." className="py-16" />
      </PageShell>
    );
  }

  if (kickedMessage) {
    return (
      <PageShell maxWidth="max-w-lg">
        <Card className="border-red-200">
          <CardBody className="space-y-4 py-10 text-center">
            <AlertTriangle className="mx-auto h-12 w-12 text-red-500" />
            <h1 className="text-xl font-bold text-slate-900">Removed From Quiz</h1>
            <p className="text-sm text-slate-600">{kickedMessage}</p>
            <Link to="/student/dashboard">
              <Button variant="primary">Return to Dashboard</Button>
            </Link>
          </CardBody>
        </Card>
      </PageShell>
    );
  }

  if (endedData) {
    const leaderboard = Array.isArray(endedData.leaderboard)
      ? endedData.leaderboard
      : [];
    const quizId = endedData.quiz_id ?? quizEvent?.ID ?? quizEvent?.id;
    const myId = currentUser?.ID ?? currentUser?.id;
    const myEntry = leaderboard.find((entry) => entry.user_id === myId);

    return (
      <PageShell maxWidth="max-w-4xl">
        <Card className="mb-6 border-indigo-200 bg-gradient-to-br from-indigo-50/70 via-white to-white">
          <CardBody className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm">
                <Trophy className="h-7 w-7" />
              </div>
              <div>
                <Badge variant="completed">Quiz Completed</Badge>
                <h1 className="mt-1 text-2xl font-bold text-slate-900">
                  {quizEvent?.quiz_event_name || "Quiz Results"}
                </h1>
                {myEntry && (
                  <p className="text-sm text-slate-600">
                    Your Rank:{" "}
                    <span className="font-bold text-indigo-700">
                      #{myEntry.rank}
                    </span>{" "}
                    &middot; Score:{" "}
                    <span className="font-bold text-slate-900">
                      {myEntry.exp_score}
                    </span>{" "}
                    &middot; Correct:{" "}
                    <span className="font-semibold text-emerald-700">
                      {myEntry.extra_json_info?.correct_count ?? 0}
                    </span>{" "}
                    / {myEntry.extra_json_info?.total_questions ?? 0}
                  </p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {quizId && (
                <Link to={`/quiz/${quizId}/results`}>
                  <Button variant="primary">Detailed Analytics</Button>
                </Link>
              )}
              <Link to="/student/dashboard">
                <Button variant="outline">Back to Dashboard</Button>
              </Link>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="font-semibold text-slate-900">Final Leaderboard</h2>
          </CardHeader>
          <CardBody>
            {leaderboard.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                No participant scores recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-2.5 pr-4">Rank</th>
                      <th className="py-2.5 pr-4">Participant</th>
                      <th className="py-2.5 pr-4">Correct</th>
                      <th className="py-2.5 text-right">Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {leaderboard.map((entry) => {
                      const isMe = entry.user_id === myId;
                      return (
                        <tr
                          key={entry.user_id}
                          className={isMe ? "bg-indigo-50/70 font-medium" : ""}
                        >
                          <td className="py-2.5 pr-4 font-bold text-slate-700">
                            #{entry.rank}
                          </td>
                          <td className="py-2.5 pr-4 text-slate-900">
                            {entry.full_name || entry.email}
                            {isMe && (
                              <span className="ml-2 text-xs font-semibold text-indigo-600">
                                (You)
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 pr-4 text-slate-600">
                            {entry.extra_json_info?.correct_count ?? 0} /{" "}
                            {entry.extra_json_info?.total_questions ?? 0}
                          </td>
                          <td className="py-2.5 text-right font-bold text-indigo-700">
                            {entry.exp_score}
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

  // Waiting Lobby before teacher starts
  if (!quizStarted) {
    return (
      <PageShell maxWidth="max-w-xl">
        <Card>
          <CardBody className="space-y-5 py-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
              <Clock className="h-7 w-7 animate-pulse" />
            </div>
            <div>
              <Badge variant="pending">Waiting Lobby</Badge>
              <h1 className="mt-2 text-2xl font-bold text-slate-900">
                {quizEvent?.quiz_event_name || "Quiz Room"}
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Channel Code:{" "}
                <span className="font-mono font-semibold text-slate-800">
                  {channelCode}
                </span>
              </p>
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-1.5 text-xs font-medium text-slate-700">
              {wsConnected ? (
                <>
                  <Wifi className="h-3.5 w-3.5 text-emerald-600" />
                  Connected &middot; Questions will appear automatically
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5 text-amber-600" />
                  Connecting to live room...
                </>
              )}
            </div>

            <div className="pt-2">
              <Button variant="outline" size="sm" onClick={handleLeaveQuiz}>
                <LogOut className="h-4 w-4" />
                Leave Lobby
              </Button>
            </div>
          </CardBody>
        </Card>
      </PageShell>
    );
  }

  const activeQuestion = questions[currentIndex] || null;
  const answeredCount = questions.filter((q) => {
    const val = answers[q.id];
    if (Array.isArray(val)) return val.length > 0;
    return val !== undefined && val !== null && val !== "";
  }).length;
  const flaggedCount = questions.filter((q) => flaggedQuestions.has(q.id)).length;
  const unansweredCount = Math.max(0, questions.length - answeredCount);

  const timerDanger = secondsLeft !== null && secondsLeft <= 15;
  const timerWarn = secondsLeft !== null && secondsLeft > 15 && secondsLeft <= 60;

  const handleProtectedClipboard = (e) => {
    if (settings.disable_copy_paste && quizStarted && !quizPaused && !submitted && !endedData) {
      e.preventDefault();
      toast.warning("Copy/cut is disabled for this quiz.");
    }
  };

  return (
    <PageShell maxWidth="max-w-4xl">
      {announcementBanner && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-950">
          <div className="flex items-center gap-2.5">
            <Megaphone className="h-4 w-4 shrink-0 text-indigo-600" />
            <div>
              <span className="font-semibold">
                {announcementBanner.sender || "Host"}:
              </span>{" "}
              {announcementBanner.message}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAnnouncementBanner(null)}
            className="rounded p-1 text-indigo-500 hover:bg-indigo-100"
            title="Dismiss announcement"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {submitted && (
        <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          <Lock className="h-4 w-4 shrink-0 text-emerald-600" />
          Submitted &middot; Waiting for host to finalize results. Your answers are locked.
        </div>
      )}

      {pacingMode === "host_paced" && (
        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900">
          Host-paced mode: Instructor controls the active question.
        </div>
      )}

      {/* Header Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div>
          <h1 className="text-lg font-bold text-slate-900">
            {quizEvent?.quiz_event_name || "Live Quiz"}
          </h1>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              {wsConnected ? (
                <Wifi className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <WifiOff className="h-3.5 w-3.5 text-red-500" />
              )}
              {wsConnected ? "Live sync on" : "Reconnecting"}
            </span>
            <span>&middot;</span>
            <span>
              Answered {answeredCount} of {questions.length}
            </span>
            {flaggedCount > 0 && (
              <>
                <span>&middot;</span>
                <span className="font-medium text-amber-700">
                  {flaggedCount} flagged
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-sm font-bold ${
              timerDanger
                ? "border-red-200 bg-red-50 text-red-700"
                : timerWarn
                ? "border-amber-200 bg-amber-50 text-amber-700"
                : "border-slate-200 bg-slate-50 text-slate-800"
            }`}
          >
            <Clock className="h-4 w-4" />
            {formatClock(secondsLeft)}
          </div>
          {!submitted && (
            <Button
              variant="primary"
              size="sm"
              disabled={quizPaused}
              onClick={() => setSubmitModalOpen(true)}
            >
              <Send className="h-3.5 w-3.5" />
              Submit Quiz
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={handleLeaveQuiz}>
            <LogOut className="h-4 w-4" />
            Leave
          </Button>
        </div>
      </div>

      {/* Question Navigator */}
      {questions.length > 0 && (
        <div className="mb-5 flex flex-wrap gap-2">
          {questions.map((q, idx) => {
            const val = answers[q.id];
            const isAnswered = Array.isArray(val)
              ? val.length > 0
              : val !== undefined && val !== null && val !== "";
            const isCurrent = idx === currentIndex;
            const isSynced = ackMap[q.id];
            const isFlagged = flaggedQuestions.has(q.id);
            const isHostLocked = pacingMode === "host_paced";

            return (
              <button
                key={q.id}
                type="button"
                disabled={isHostLocked}
                onClick={() => {
                  if (!isHostLocked) setCurrentIndex(idx);
                }}
                className={`relative flex h-9 min-w-[2.25rem] items-center justify-center gap-1 rounded-lg border px-2 text-xs font-semibold transition ${
                  isCurrent
                    ? "border-indigo-600 bg-indigo-600 text-white shadow-xs"
                    : isFlagged
                    ? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                    : isAnswered
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                } ${isHostLocked ? "cursor-default opacity-80" : ""}`}
              >
                <span>{idx + 1}</span>
                {isFlagged && (
                  <Flag className="h-3 w-3 fill-current text-amber-500" />
                )}
                {!isFlagged && isAnswered && isSynced && !isCurrent && (
                  <Check className="h-3 w-3" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Question Card */}
      {!activeQuestion ? (
        <Card>
          <CardBody className="py-12 text-center text-sm text-slate-500">
            Waiting for questions payload from server...
          </CardBody>
        </Card>
      ) : (
        <Card
          onCopy={handleProtectedClipboard}
          onCut={handleProtectedClipboard}
          onContextMenu={handleProtectedClipboard}
          className={settings.disable_copy_paste && !submitted ? "select-none" : ""}
        >
          <CardHeader className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Question {currentIndex + 1} of {questions.length}
              </span>
              <Badge variant="default">
                {activeQuestion.type.replace("_", " ").toUpperCase()}
              </Badge>
              <Badge variant="active">{activeQuestion.points || 1} pts</Badge>
              {Number(activeQuestion.negative_points) > 0 && (
                <Badge variant="paused">
                  -{activeQuestion.negative_points} wrong
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-3 text-xs font-medium">
              <button
                type="button"
                onClick={() => handleToggleFlag(activeQuestion.id)}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 transition ${
                  flaggedQuestions.has(activeQuestion.id)
                    ? "border-amber-300 bg-amber-50 text-amber-800"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Flag className="h-3.5 w-3.5" />
                {flaggedQuestions.has(activeQuestion.id) ? "Flagged" : "Flag"}
              </button>
              {submitted ? (
                <span className="inline-flex items-center gap-1 text-emerald-700">
                  <Lock className="h-3.5 w-3.5" />
                  Locked
                </span>
              ) : ackMap[activeQuestion.id] ? (
                <span className="inline-flex items-center gap-1 text-emerald-600">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Saved
                </span>
              ) : answers[activeQuestion.id] !== undefined ? (
                <span className="text-amber-600">Syncing...</span>
              ) : (
                <span className="text-slate-400">Not answered</span>
              )}
            </div>
          </CardHeader>

          <CardBody className={`space-y-6 ${quizPaused ? "pointer-events-none select-none opacity-15 blur-sm" : ""}`}>
            <div className="text-base font-medium leading-relaxed text-slate-900">
              <RichContentRenderer
                html={activeQuestion.content_html}
                text={activeQuestion.text}
              />
            </div>

            {(activeQuestion.type === "mcq" || activeQuestion.type === "true_false") && (
              <div className="space-y-2.5">
                {(activeQuestion.options?.length
                  ? activeQuestion.options
                  : [{ option: "True" }, { option: "False" }]
                ).map((opt, oIdx) => {
                  const selectedArr = Array.isArray(answers[activeQuestion.id])
                    ? answers[activeQuestion.id]
                    : [];
                  const isSelected = selectedArr.includes(opt.option);

                  return (
                    <button
                      key={`${activeQuestion.id}-${oIdx}`}
                      type="button"
                      disabled={quizPaused || submitted}
                      onClick={() =>
                        handleSelectMcq(activeQuestion.id, opt.option)
                      }
                      className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${
                        isSelected
                          ? "border-indigo-600 bg-indigo-50/70 font-medium text-indigo-950 shadow-xs"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          isSelected
                            ? "border-indigo-600 bg-indigo-600 text-white"
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {isSelected && (
                          <span className="h-2 w-2 rounded-full bg-white" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <RichContentRenderer html={opt.html} text={opt.option} />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {activeQuestion.type === "msq" && (
              <div className="space-y-2.5">
                <p className="text-xs text-slate-500">
                  Select all matching options:
                </p>
                {(activeQuestion.options || []).map((opt, oIdx) => {
                  const selectedArr = Array.isArray(answers[activeQuestion.id])
                    ? answers[activeQuestion.id]
                    : [];
                  const isSelected = selectedArr.includes(opt.option);

                  return (
                    <button
                      key={`${activeQuestion.id}-${oIdx}`}
                      type="button"
                      disabled={quizPaused || submitted}
                      onClick={() =>
                        handleToggleMsq(activeQuestion.id, opt.option)
                      }
                      className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${
                        isSelected
                          ? "border-indigo-600 bg-indigo-50/70 font-medium text-indigo-950 shadow-xs"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                          isSelected
                            ? "border-indigo-600 bg-indigo-600 text-white"
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {isSelected && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <RichContentRenderer html={opt.html} text={opt.option} />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {activeQuestion.type === "numeric" && (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <Input
                    label="Numeric Answer"
                    type="number"
                    step="any"
                    disabled={quizPaused || submitted}
                    placeholder="Enter a numeric value"
                    value={
                      numericDrafts[activeQuestion.id] ??
                      (answers[activeQuestion.id] !== undefined
                        ? String(answers[activeQuestion.id])
                        : "")
                    }
                    onChange={(e) =>
                      handleNumericChange(activeQuestion.id, e.target.value)
                    }
                  />
                </div>
                <Button
                  type="button"
                  variant="primary"
                  disabled={quizPaused || submitted}
                  onClick={() => handleSaveNumericNow(activeQuestion.id)}
                >
                  Save Answer
                </Button>
              </div>
            )}

            {activeQuestion.type === "short_answer" && (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <Input
                    label="Short Answer"
                    type="text"
                    disabled={quizPaused || submitted}
                    placeholder="Type your response..."
                    value={
                      shortDrafts[activeQuestion.id] ??
                      (typeof answers[activeQuestion.id] === "string"
                        ? answers[activeQuestion.id]
                        : "")
                    }
                    onChange={(e) =>
                      handleShortChange(activeQuestion.id, e.target.value)
                    }
                  />
                </div>
                <Button
                  type="button"
                  variant="primary"
                  disabled={quizPaused || submitted}
                  onClick={() => handleSaveShortNow(activeQuestion.id)}
                >
                  Save Answer
                </Button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
              <Button
                variant="outline"
                disabled={quizPaused || pacingMode === "host_paced" || currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <span className="text-xs text-slate-500">
                {pacingMode === "host_paced"
                  ? "Host controls navigation"
                  : submitted
                  ? "Answers locked after submission"
                  : "Use Left/Right arrow keys to navigate"}
              </span>
              {currentIndex >= questions.length - 1 && !submitted ? (
                <Button
                  variant="primary"
                  disabled={quizPaused}
                  onClick={() => setSubmitModalOpen(true)}
                >
                  <Send className="h-4 w-4" />
                  Submit Quiz Early
                </Button>
              ) : (
                <Button
                  variant="primary"
                  disabled={
                    quizPaused ||
                    pacingMode === "host_paced" ||
                    currentIndex >= questions.length - 1
                  }
                  onClick={() =>
                    setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
                  }
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              )}
            </div>
          </CardBody>
        </Card>
      )}

      <Modal
        open={submitModalOpen}
        onClose={() => {
          if (!submittingEarly) setSubmitModalOpen(false);
        }}
        title="Submit Quiz Now?"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Once submitted, your answers are finalized and locked until the host ends the quiz and publishes results.
          </p>
          <div className="grid grid-cols-3 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
            <div>
              <p className="text-lg font-bold text-emerald-700">{answeredCount}</p>
              <p className="text-xs text-slate-500">Answered</p>
            </div>
            <div>
              <p className="text-lg font-bold text-amber-700">{flaggedCount}</p>
              <p className="text-xs text-slate-500">Flagged</p>
            </div>
            <div>
              <p className="text-lg font-bold text-slate-700">{unansweredCount}</p>
              <p className="text-xs text-slate-500">Unanswered</p>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={submittingEarly}
              onClick={() => setSubmitModalOpen(false)}
            >
              Keep Reviewing
            </Button>
            <Button
              type="button"
              variant="primary"
              loading={submittingEarly}
              onClick={handleConfirmEarlySubmit}
            >
              <Send className="h-4 w-4" />
              Confirm & Submit
            </Button>
          </div>
        </div>
      </Modal>

      {quizPaused && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-orange-300 bg-white p-8 text-center shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-100 text-orange-600">
              <PauseCircle className="h-8 w-8" />
            </div>
            <div>
              <Badge variant="paused">Quiz Paused</Badge>
              <h2 className="mt-2 text-2xl font-bold text-slate-900">
                Quiz Paused by Host
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Your answers are safely preserved and inputs are locked until the host resumes.
              </p>
            </div>
            {pauseReason && (
              <div className="rounded-xl border border-orange-200 bg-orange-50 px-3.5 py-2.5 text-sm font-medium text-orange-800">
                {pauseReason}
              </div>
            )}
            <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 font-mono text-base font-bold text-slate-800">
              <Clock className="h-4 w-4 text-orange-600" />
              Frozen at {formatClock(secondsLeft)}
            </div>
          </div>
        </div>
      )}
    </PageShell>
  );
}
