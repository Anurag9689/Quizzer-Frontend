import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { getDashboardPath, useAuth } from "@/contexts/AuthContext";
import PageShell from "@/components/layout/PageShell";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";

export default function VerifyEmail() {
  const { verifyEmail } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const stateEmail = location.state?.email || "";
  const devOtp = location.state?.devOtp || "";
  const redirectParam = location.state?.redirect || null;

  const [email, setEmail] = useState(stateEmail);
  const [otp, setOtp] = useState(devOtp);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await verifyEmail(email.trim(), otp.trim());
    setSubmitting(false);

    if (!res.ok) {
      toast.error(res.error);
      return;
    }

    toast.success("Account verified and signed in!");
    const target =
      redirectParam && redirectParam.startsWith("/")
        ? redirectParam
        : getDashboardPath(res.user?.user_type);
    navigate(target, { replace: true });
  };

  return (
    <PageShell maxWidth="max-w-md">
      <Card>
        <CardHeader>
          <h1 className="text-xl font-bold text-slate-900">Verify your email</h1>
          <p className="mt-1 text-sm text-slate-500">
            Enter the 6-digit OTP to activate your account
          </p>
        </CardHeader>
        <CardBody className="space-y-4">
          {devOtp && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              <span className="font-semibold">Local Dev Mode:</span> SMTP is
              disabled on the backend, so your verification OTP is{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono font-bold">
                {devOtp}
              </code>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email"
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="6-Digit OTP"
              type="text"
              required
              maxLength={6}
              placeholder="123456"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
            />

            <Button type="submit" fullWidth disabled={submitting}>
              {submitting ? "Verifying..." : "Verify & Sign In"}
            </Button>
          </form>

          <p className="text-center text-sm text-slate-600">
            Need to start over?{" "}
            <Link to="/register" className="font-semibold text-indigo-600 hover:underline">
              Back to Register
            </Link>
          </p>
        </CardBody>
      </Card>
    </PageShell>
  );
}
