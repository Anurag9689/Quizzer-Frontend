import { Link } from "react-router-dom";
import { ArrowRight, BarChart3, QrCode, ShieldCheck, Timer, Trophy, Users } from "lucide-react";
import { getDashboardPath, useAuth } from "@/contexts/AuthContext";
import PageShell from "@/components/layout/PageShell";
import Button from "@/components/ui/Button";
import { Card, CardBody } from "@/components/ui/Card";
import quizzerFlow from "@/assets/images/quizzer_flow.png";

const features = [
  {
    icon: Timer,
    title: "Live Synchronized Quizzes",
    desc: "Teachers control room lobbies, start countdown timers for all students simultaneously, and receive real-time answer updates over WebSockets.",
  },
  {
    icon: QrCode,
    title: "Instant QR & Code Joining",
    desc: "Every quiz gets a shareable channel code and scannable QR code so students can jump into the lobby in seconds.",
  },
  {
    icon: ShieldCheck,
    title: "Role-Based Access",
    desc: "Dedicated workflows for Admins, Teachers, and Students—with server-side answer sanitization so solutions never leak mid-quiz.",
  },
  {
    icon: BarChart3,
    title: "MCQ, MSQ & Numeric Auto-Grading",
    desc: "Supports single-choice, multi-select, and numeric questions with instant evaluation, per-question accuracy, and timing analytics.",
  },
  {
    icon: Trophy,
    title: "Live Leaderboards & CSV Export",
    desc: "Ranked scoreboards publish automatically when a quiz ends or timer expires, complete with score charts and CSV export.",
  },
  {
    icon: Users,
    title: "Active Room Moderation",
    desc: "Hosts see connected participants in real time and can remove unauthorized users before or during a live quiz session.",
  },
];

export default function Home() {
  const { currentUser } = useAuth();

  return (
    <PageShell>
      {/* Hero */}
      <section className="grid items-center gap-10 py-6 lg:grid-cols-2 lg:py-12">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            Real-Time Classroom & Competition Platform
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Run interactive live quizzes with{" "}
            <span className="text-indigo-600">instant analytics</span>
          </h1>
          <p className="text-base leading-relaxed text-slate-600 sm:text-lg">
            Create MCQ, MSQ, and numeric quizzes, invite participants via QR or
            channel code, monitor live submissions over WebSockets, and review
            auto-graded leaderboards the moment time runs out.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {currentUser ? (
              <>
                <Link to={getDashboardPath(currentUser.user_type)}>
                  <Button size="lg">
                    Go to Dashboard
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                {(currentUser.user_type === "teacher" ||
                  currentUser.user_type === "admin") && (
                  <Link to="/teacher/create-quiz">
                    <Button variant="outline" size="lg">
                      Create New Quiz
                    </Button>
                  </Link>
                )}
                <Link to="/student/join">
                  <Button variant="outline" size="lg">
                    Join with Code
                  </Button>
                </Link>
              </>
            ) : (
              <>
                <Link to="/register">
                  <Button size="lg">
                    Create Free Account
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/login">
                  <Button variant="outline" size="lg">
                    Sign In
                  </Button>
                </Link>
                <Link to="/student/join">
                  <Button variant="ghost" size="lg">
                    Join Quiz
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-lg">
          <img
            src={quizzerFlow}
            alt="Quizzer platform workflow"
            className="w-full rounded-xl object-cover"
          />
        </div>
      </section>

      {/* Features */}
      <section className="py-10">
        <div className="mb-8 max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Built for live classroom pacing & grading
          </h2>
          <p className="mt-2 text-slate-600">
            Everything needed from quiz authoring and participant moderation to
            post-quiz score breakdowns.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <Card key={f.title} className="transition-shadow hover:shadow-md">
                <CardBody className="space-y-3">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {f.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600">
                    {f.desc}
                  </p>
                </CardBody>
              </Card>
            );
          })}
        </div>
      </section>
    </PageShell>
  );
}
