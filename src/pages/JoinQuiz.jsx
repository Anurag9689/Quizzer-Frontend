import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowRight, Lock, QrCode } from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage, quizAPI } from "@/services/api";
import PageShell from "@/components/layout/PageShell";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Spinner from "@/components/ui/Spinner";

export default function JoinQuiz() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialCode = (searchParams.get("code") || "").trim();

  const [channelCode, setChannelCode] = useState(initialCode);
  const [passcode, setPasscode] = useState("");
  const [showPasscode, setShowPasscode] = useState(false);
  const [joining, setJoining] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const autoJoinedRef = useRef(false);

  const attemptJoin = useCallback(
    async (rawCode, rawPass = "") => {
      const code = (rawCode || "").trim();
      if (!code) {
        setErrorMsg("Please enter a valid channel code.");
        return;
      }

      setJoining(true);
      setErrorMsg("");
      try {
        const res = await quizAPI.joinQuiz(code, rawPass.trim());
        const quizEvent = res.data?.quiz_event;
        const quizJson = res.data?.quiz_json;
        const quizId = quizEvent?.ID ?? quizEvent?.id;

        if (quizEvent?.status === "completed" && quizId) {
          toast.info("This quiz has already finished. Viewing results.");
          navigate(`/quiz/${quizId}/results`, { replace: true });
          return;
        }

        toast.success(res.data?.message || "Joined quiz room");
        navigate(`/student/quiz/${encodeURIComponent(code)}`, {
          state: { quizEvent, quizJson },
        });
      } catch (err) {
        const respData = err?.response?.data;
        if (respData?.passcode_required) {
          setShowPasscode(true);
        }
        const msg = getErrorMessage(
          err,
          "Could not join quiz. Check the channel code and try again."
        );
        setErrorMsg(msg);
        toast.error(msg);
      } finally {
        setJoining(false);
      }
    },
    [navigate]
  );

  useEffect(() => {
    if (initialCode && !autoJoinedRef.current) {
      autoJoinedRef.current = true;
      attemptJoin(initialCode, "");
    }
  }, [initialCode, attemptJoin]);

  const handleSubmit = (e) => {
    e.preventDefault();
    attemptJoin(channelCode, passcode);
  };

  return (
    <PageShell maxWidth="max-w-lg">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Join Live Quiz</h1>
              <p className="text-xs text-slate-500">
                Enter your instructor&apos;s room code to enter the live lobby
              </p>
            </div>
          </div>
        </CardHeader>
        <CardBody>
          {joining ? (
            <Spinner label={`Joining channel ${channelCode}...`} className="py-10" />
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <Input
                label="Channel Code"
                placeholder="Enter channel code"
                value={channelCode}
                onChange={(e) => setChannelCode(e.target.value)}
                required
                autoFocus={!showPasscode}
              />

              {showPasscode ? (
                <Input
                  label="Room Passcode"
                  placeholder="Enter host passcode"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  autoFocus
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setShowPasscode(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
                >
                  <Lock className="h-3.5 w-3.5" />
                  Room requires a passcode?
                </button>
              )}

              <Button type="submit" variant="primary" fullWidth>
                Enter Quiz Lobby
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          )}
        </CardBody>
      </Card>
    </PageShell>
  );
}
