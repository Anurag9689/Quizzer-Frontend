import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { getDashboardPath, useAuth } from "@/contexts/AuthContext";
import PageShell from "@/components/layout/PageShell";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get("redirect");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await login(email.trim(), password);
    setSubmitting(false);

    if (!res.ok) {
      toast.error(res.error);
      return;
    }

    toast.success("Signed in successfully");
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
          <h1 className="text-xl font-bold text-slate-900">Sign in to Quizzer</h1>
          <p className="mt-1 text-sm text-slate-500">
            Access your teacher, student, or admin workspace
          </p>
        </CardHeader>
        <CardBody>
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
              label="Password"
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <div className="flex justify-end">
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-indigo-600 hover:underline"
              >
                Forgot password?
              </Link>
            </div>

            <Button type="submit" fullWidth disabled={submitting}>
              {submitting ? "Signing in..." : "Sign In"}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            Don&apos;t have an account?{" "}
            <Link
              to={`/register${redirectParam ? `?redirect=${encodeURIComponent(redirectParam)}` : ""}`}
              className="font-semibold text-indigo-600 hover:underline"
            >
              Register
            </Link>
          </p>
        </CardBody>
      </Card>
    </PageShell>
  );
}
