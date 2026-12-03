import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Pause, Play, Radio, RefreshCw, Square } from "lucide-react";
import { toast } from "sonner";
import { adminAPI, getErrorMessage, quizAPI } from "@/services/api";
import AdminShell from "@/components/layout/AdminShell";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Spinner from "@/components/ui/Spinner";

export default function AdminLiveRooms() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getLiveRooms();
      setRooms(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load live rooms"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handlePause = async (quizId) => {
    setBusyId(quizId);
    try {
      await quizAPI.pauseQuiz(quizId, "Paused by administrator");
      toast.warning("Room paused");
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to pause room"));
    } finally {
      setBusyId(null);
    }
  };

  const handleResume = async (quizId) => {
    setBusyId(quizId);
    try {
      await quizAPI.resumeQuiz(quizId);
      toast.success("Room resumed");
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to resume room"));
    } finally {
      setBusyId(null);
    }
  };

  const handleForceEnd = async (quizId, name) => {
    if (!window.confirm(`Force-end live quiz "${name}" and grade now?`)) return;
    setBusyId(quizId);
    try {
      await quizAPI.endQuiz(quizId);
      toast.success("Quiz finalized");
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to force-end quiz"));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminShell
      title="Live Quiz Operations"
      subtitle="Monitor every active room across teachers, join as Co-Host, or pause/end remotely"
      actions={
        <Button variant="outline" size="sm" onClick={load}>
          <RefreshCw className="h-4 w-4" />
          Refresh Rooms
        </Button>
      }
    >
      <Card>
        <CardHeader className="flex items-center gap-2">
          <Radio className="h-4 w-4 text-emerald-600" />
          <h2 className="font-semibold text-slate-900">
            Active & Pending Socket Rooms ({rooms.length})
          </h2>
        </CardHeader>
        <CardBody>
          {loading ? (
            <Spinner label="Scanning active rooms..." className="py-12" />
          ) : rooms.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No live WebSocket quiz rooms are currently open.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2.5 pr-4">Quiz</th>
                    <th className="py-2.5 pr-4">Host</th>
                    <th className="py-2.5 pr-4">Channel</th>
                    <th className="py-2.5 pr-4">State</th>
                    <th className="py-2.5 pr-4">Connected</th>
                    <th className="py-2.5 text-right">Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rooms.map((r) => {
                    const state = r.ended
                      ? "completed"
                      : r.paused
                      ? "paused"
                      : r.started
                      ? "active"
                      : "pending";
                    const busy = busyId === r.quiz_event_id;

                    return (
                      <tr key={r.channel_code} className="hover:bg-slate-50/70">
                        <td className="py-3 pr-4 font-medium text-slate-900">
                          {r.quiz_event_name || `Quiz #${r.quiz_event_id}`}
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-600">
                          <div className="font-medium text-slate-800">
                            {r.host_name}
                          </div>
                          <div>{r.host_email}</div>
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-slate-600">
                          {r.channel_code}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant={state}>{state}</Badge>
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-600">
                          {r.connected_students} students · {r.connected_hosts} hosts
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <Link to={`/teacher/quiz/${r.quiz_event_id}/host`}>
                              <Button variant="outline" size="sm">
                                <ExternalLink className="h-3.5 w-3.5" />
                                Co-Host
                              </Button>
                            </Link>
                            {r.started && !r.ended && !r.paused && (
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={busy}
                                onClick={() => handlePause(r.quiz_event_id)}
                                className="border-orange-300 text-orange-700 hover:bg-orange-50"
                              >
                                <Pause className="h-3.5 w-3.5" />
                                Pause
                              </Button>
                            )}
                            {r.started && !r.ended && r.paused && (
                              <Button
                                variant="primary"
                                size="sm"
                                disabled={busy}
                                onClick={() => handleResume(r.quiz_event_id)}
                              >
                                <Play className="h-3.5 w-3.5" />
                                Resume
                              </Button>
                            )}
                            {!r.ended && (
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={busy}
                                onClick={() =>
                                  handleForceEnd(r.quiz_event_id, r.quiz_event_name)
                                }
                                className="text-red-600 hover:bg-red-50"
                              >
                                <Square className="h-3.5 w-3.5" />
                                End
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
    </AdminShell>
  );
}
