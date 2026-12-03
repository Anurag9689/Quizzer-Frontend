import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import PageShell from "@/components/layout/PageShell";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";

export default function ForgotPassword() {
  const { forgotPassword, changePassword } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [devOtp, setDevOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await forgotPassword(email.trim());
    setSubmitting(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    const generated = res.data?.otp || "";
    setDevOtp(generated);
    if (generated) setOtp(generated);
    toast.success(res.data?.message || "Reset OTP sent");
    setStep(2);
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    setSubmitting(true);
    const res = await changePassword(email.trim(), newPassword, otp.trim());
    setSubmitting(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Password updated! Please sign in.");
    navigate("/login");
  };

  return (
    <PageShell maxWidth="max-w-md">
      <Card>
        <CardHeader>
          <h1 className="text-xl font-bold text-slate-900">Reset your password</h1>
          <p className="mt-1 text-sm text-slate-500">
            {step === 1
              ? "Enter your account email to receive a reset OTP"
              : "Enter the OTP and your new password"}
          </p>
        </CardHeader>
        <CardBody className="space-y-4">
          {step === 1 ? (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <Input
                label="Email"
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Button type="submit" fullWidth disabled={submitting}>
                {submitting ? "Sending OTP..." : "Send Reset OTP"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleChangePassword} className="space-y-4">
              {devOtp && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                  <span className="font-semibold">Local Dev Mode OTP:</span>{" "}
                  <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono font-bold">
                    {devOtp}
                  </code>
                </div>
              )}
              <Input
                label="6-Digit OTP"
                type="text"
                required
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
              />
              <Input
                label="New Password"
                type="password"
                required
                minLength={6}
                placeholder="Minimum 6 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <Button type="submit" fullWidth disabled={submitting}>
                {submitting ? "Updating..." : "Update Password"}
              </Button>
            </form>
          )}

          <p className="text-center text-sm text-slate-600">
            Remembered your password?{" "}
            <Link to="/login" className="font-semibold text-indigo-600 hover:underline">
              Back to Sign In
            </Link>
          </p>
        </CardBody>
      </Card>
    </PageShell>
  );
}
