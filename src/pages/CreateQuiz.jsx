import { Suspense, lazy, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, ChevronUp, Eye, Plus, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage, quizAPI } from "@/services/api";
import PageShell from "@/components/layout/PageShell";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Modal from "@/components/ui/Modal";
import Spinner from "@/components/ui/Spinner";
import RichContentRenderer from "@/components/editor/RichContentRenderer";

const RichQuestionEditor = lazy(() =>
  import("@/components/editor/RichQuestionEditor")
);

function stripHtmlClient(html) {
  if (!html) return "";
  if (typeof window !== "undefined" && window.DOMParser) {
    const doc = new DOMParser().parseFromString(String(html), "text/html");
    return (doc.body.textContent || "").replace(/\s+/g, " ").trim();
  }
  return String(html).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

const makeEmptyQuestion = (id) => ({
  id,
  text: "",
  content_html: "",
  explanation: "",
  explanation_html: "",
  showExplanation: false,
  type: "mcq",
  points: 5,
  options: [
    { option: "", html: "", rich: false, correct: true },
    { option: "", html: "", rich: false, correct: false },
    { option: "", html: "", rich: false, correct: false },
    { option: "", html: "", rich: false, correct: false },
  ],
  correct_answer: 0,
});

const SAMPLE_QUIZ = {
  title: "STEM & Full-Stack Mastery Sample",
  duration: 180,
  questions: [
    {
      id: 1,
      text: "Evaluate the definite integral: ∫_0^1 x^2 dx",
      content_html:
        '<p>Evaluate the definite integral: <span data-type="math" data-latex="\\int_{0}^{1} x^{2}\\,dx" data-display="false"></span></p>',
      explanation: "The antiderivative of x^2 is x^3 / 3. Evaluating from 0 to 1 gives 1/3.",
      explanation_html:
        '<p>The antiderivative of <span data-type="math" data-latex="x^{2}" data-display="false"></span> is <span data-type="math" data-latex="\\frac{x^{3}}{3}" data-display="false"></span>. Evaluating from 0 to 1 yields <span data-type="math" data-latex="\\frac{1}{3}" data-display="false"></span>.</p>',
      showExplanation: true,
      type: "mcq",
      points: 5,
      options: [
        { option: "1/2", html: '<p><span data-type="math" data-latex="\\frac{1}{2}" data-display="false"></span></p>', rich: true, correct: false },
        { option: "1/3", html: '<p><span data-type="math" data-latex="\\frac{1}{3}" data-display="false"></span></p>', rich: true, correct: true },
        { option: "2/3", html: '<p><span data-type="math" data-latex="\\frac{2}{3}" data-display="false"></span></p>', rich: true, correct: false },
        { option: "1", html: "<p>1</p>", rich: false, correct: false },
      ],
      correct_answer: 0,
    },
    {
      id: 2,
      text: "Which statements are true about HTTP status codes and WebSockets?",
      content_html:
        "<p>Select <strong>all</strong> true statements regarding HTTP &amp; WebSockets:</p><ul><li>Consider status semantics and full-duplex transport.</li></ul>",
      explanation: "WebSockets provide full-duplex TCP framing, and 204 indicates No Content.",
      explanation_html:
        "<p><strong>WebSocket</strong> upgrades an HTTP/1.1 connection to full-duplex framing, and <code>204</code> denotes success with no body.</p>",
      showExplanation: true,
      type: "msq",
      points: 4,
      options: [
        { option: "WebSocket provides full-duplex communication", html: "", rich: false, correct: true },
        { option: "HTTP 204 means No Content", html: "", rich: false, correct: true },
        { option: "HTTP 403 means Not Found", html: "", rich: false, correct: false },
        { option: "UDP guarantees packet order", html: "", rich: false, correct: false },
      ],
      correct_answer: 0,
    },
    {
      id: 3,
      text: "What value is returned by sum([2, 4, 6])?",
      content_html:
        "<p>What value is printed by the following snippet?</p><pre><code>const nums = [2, 4, 6];\nconsole.log(nums.reduce((a, b) =&gt; a + b, 0));</code></pre>",
      explanation: "2 + 4 + 6 = 12.",
      explanation_html: "<p>Summing the array elements yields <strong>12</strong>.</p>",
      showExplanation: true,
      type: "numeric",
      points: 3,
      options: [],
      correct_answer: 12,
    },
  ],
};

export default function CreateQuiz() {
  const navigate = useNavigate();

  const [quizName, setQuizName] = useState("");
  const [duration, setDuration] = useState(120);
  const [settings, setSettings] = useState({
    allow_student_review: true,
    show_correct_answers: true,
    show_explanations: true,
    show_leaderboard: true,
  });
  const [questions, setQuestions] = useState([makeEmptyQuestion(1)]);
  const [submitting, setSubmitting] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const loadSample = () => {
    setQuizName(SAMPLE_QUIZ.title);
    setDuration(SAMPLE_QUIZ.duration);
    setQuestions(JSON.parse(JSON.stringify(SAMPLE_QUIZ.questions)));
    toast.info("Loaded rich sample quiz with LaTeX & code blocks");
  };

  const addQuestion = () => {
    const nextId =
      questions.length > 0 ? Math.max(...questions.map((q) => q.id)) + 1 : 1;
    setQuestions([...questions, makeEmptyQuestion(nextId)]);
  };

  const removeQuestion = (idx) => {
    if (questions.length <= 1) {
      toast.error("A quiz must have at least one question");
      return;
    }
    setQuestions(questions.filter((_, i) => i !== idx));
  };

  const updateQuestion = (idx, patch) => {
    setQuestions((prev) =>
      prev.map((q, i) => (i === idx ? { ...q, ...patch } : q))
    );
  };

  const handleTypeChange = (idx, newType) => {
    const cur = questions[idx];
    if (newType === "numeric") {
      updateQuestion(idx, { type: newType });
      return;
    }
    const baseOpts =
      cur.options && cur.options.length >= 2
        ? cur.options
        : [
            { option: "", html: "", rich: false, correct: true },
            { option: "", html: "", rich: false, correct: false },
          ];
    if (newType === "mcq") {
      const firstCorrect = baseOpts.findIndex((o) => o.correct);
      const chosen = firstCorrect >= 0 ? firstCorrect : 0;
      updateQuestion(idx, {
        type: newType,
        options: baseOpts.map((o, i) => ({ ...o, correct: i === chosen })),
      });
    } else {
      updateQuestion(idx, { type: newType, options: baseOpts });
    }
  };

  const updateOption = (qIdx, oIdx, patch) => {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIdx) return q;
        let nextOpts = q.options.map((o, i) =>
          i === oIdx ? { ...o, ...patch } : o
        );
        if (q.type === "mcq" && patch.correct === true) {
          nextOpts = nextOpts.map((o, i) => ({ ...o, correct: i === oIdx }));
        }
        return { ...q, options: nextOpts };
      })
    );
  };

  const addOption = (qIdx) => {
    const q = questions[qIdx];
    updateQuestion(qIdx, {
      options: [...q.options, { option: "", html: "", rich: false, correct: false }],
    });
  };

  const removeOption = (qIdx, oIdx) => {
    const q = questions[qIdx];
    if (q.options.length <= 2) {
      toast.error("At least 2 options are required");
      return;
    }
    updateQuestion(qIdx, {
      options: q.options.filter((_, i) => i !== oIdx),
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!quizName.trim()) {
      toast.error("Quiz title is required");
      return;
    }
    if (Number(duration) <= 0) {
      toast.error("Duration must be greater than 0 seconds");
      return;
    }

    const formattedQuestions = [];
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const plainPrompt =
        (q.text || "").trim() || stripHtmlClient(q.content_html);
      const hasMediaBlock =
        q.content_html && q.content_html.includes('data-type="quiz-media"');

      if (!plainPrompt && !hasMediaBlock) {
        toast.error(`Question ${i + 1} needs prompt text or media`);
        return;
      }
      const promptFallback = plainPrompt || `Question ${i + 1}`;

      const pts = Number(q.points);
      if (!Number.isFinite(pts) || pts <= 0) {
        toast.error(`Question ${i + 1} points must be > 0`);
        return;
      }

      const expPlain =
        (q.explanation || "").trim() || stripHtmlClient(q.explanation_html);

      const baseQ = {
        id: i + 1,
        text: promptFallback,
        ...(q.content_html ? { content_html: q.content_html } : {}),
        ...(expPlain ? { explanation: expPlain } : {}),
        ...(q.explanation_html ? { explanation_html: q.explanation_html } : {}),
        type: q.type,
        points: pts,
      };

      if (q.type === "numeric") {
        const num = Number(q.correct_answer);
        if (!Number.isFinite(num)) {
          toast.error(`Question ${i + 1} needs a valid numeric answer`);
          return;
        }
        formattedQuestions.push({
          ...baseQ,
          correct_answer: num,
        });
      } else {
        const cleanedOpts = q.options
          .map((o, oIdx) => {
            const optHtml = o.rich ? o.html || "" : "";
            const optPlain =
              (o.option || "").trim() ||
              stripHtmlClient(optHtml) ||
              (optHtml.includes('data-type="quiz-media"')
                ? `Option ${oIdx + 1}`
                : "");
            return {
              option: optPlain,
              ...(optHtml ? { html: optHtml } : {}),
              correct: !!o.correct,
            };
          })
          .filter((o) => o.option !== "");

        if (cleanedOpts.length < 2) {
          toast.error(`Question ${i + 1} needs at least 2 non-empty options`);
          return;
        }
        if (!cleanedOpts.some((o) => o.correct)) {
          toast.error(`Question ${i + 1} must have at least one correct option`);
          return;
        }

        // Ensure uniqueness of option labels used for backend grading
        const seen = new Set();
        for (let k = 0; k < cleanedOpts.length; k++) {
          let label = cleanedOpts[k].option;
          if (seen.has(label.toLowerCase())) {
            label = `${label} (${k + 1})`;
            cleanedOpts[k].option = label;
          }
          seen.add(label.toLowerCase());
        }

        formattedQuestions.push({
          ...baseQ,
          options: cleanedOpts,
        });
      }
    }

    setSubmitting(true);
    try {
      const res = await quizAPI.createQuiz({
        quiz_event_name: quizName.trim(),
        quiz_json: {
          duration: Number(duration),
          status: "pending",
          settings,
          questions: formattedQuestions,
        },
      });
      const createdId = res.data?.quiz_event?.ID ?? res.data?.quiz_event?.id;
      toast.success(`Quiz created! Channel code: ${res.data?.channel_code}`);
      navigate(`/teacher/quiz/${createdId}/host`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to create quiz"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageShell maxWidth="max-w-5xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Create New Quiz</h1>
          <p className="text-sm text-slate-500">
            Rich document studio supporting LaTeX equations, code, tables, and multimedia
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => setPreviewOpen(true)}>
            <Eye className="h-4 w-4 text-indigo-600" />
            Preview Questions
          </Button>
          <Button type="button" variant="outline" onClick={loadSample}>
            <Sparkles className="h-4 w-4 text-amber-500" />
            Load Rich Sample
          </Button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* General Settings */}
        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold text-slate-900">
              Event & Review Settings
            </h2>
          </CardHeader>
          <CardBody className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Input
                  label="Quiz Title"
                  required
                  placeholder="e.g. Data Structures Mid-Term"
                  value={quizName}
                  onChange={(e) => setQuizName(e.target.value)}
                />
              </div>
              <Input
                label="Duration (seconds)"
                type="number"
                min={10}
                max={7200}
                required
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
              />
            </div>

            <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
              <label className="flex items-start gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={settings.allow_student_review}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      allow_student_review: e.target.checked,
                    }))
                  }
                  className="mt-1 h-4 w-4 accent-indigo-600"
                />
                <span>
                  <span className="block font-medium text-slate-800">
                    Allow post-quiz student answer review
                  </span>
                  <span className="text-xs text-slate-500">
                    Let students see which questions they got right or wrong after ending
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-2.5 text-sm">
                <input
                  type="checkbox"
                  disabled={!settings.allow_student_review}
                  checked={settings.show_correct_answers}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      show_correct_answers: e.target.checked,
                    }))
                  }
                  className="mt-1 h-4 w-4 accent-indigo-600"
                />
                <span className={!settings.allow_student_review ? "opacity-50" : ""}>
                  <span className="block font-medium text-slate-800">
                    Show correct answers during review
                  </span>
                  <span className="text-xs text-slate-500">
                    Reveal official answer keys alongside the student&apos;s choice
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-2.5 text-sm">
                <input
                  type="checkbox"
                  disabled={!settings.allow_student_review}
                  checked={settings.show_explanations}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      show_explanations: e.target.checked,
                    }))
                  }
                  className="mt-1 h-4 w-4 accent-indigo-600"
                />
                <span className={!settings.allow_student_review ? "opacity-50" : ""}>
                  <span className="block font-medium text-slate-800">
                    Show question explanations
                  </span>
                  <span className="text-xs text-slate-500">
                    Display worked solutions and rich feedback notes after completion
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={settings.show_leaderboard}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      show_leaderboard: e.target.checked,
                    }))
                  }
                  className="mt-1 h-4 w-4 accent-indigo-600"
                />
                <span>
                  <span className="block font-medium text-slate-800">
                    Show class leaderboard to students
                  </span>
                  <span className="text-xs text-slate-500">
                    Turn off to show students only their own rank and score
                  </span>
                </span>
              </label>
            </div>
          </CardBody>
        </Card>

        {/* Questions */}
        {questions.map((q, qIdx) => (
          <Card key={q.id}>
            <CardHeader className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-slate-800">
                  Question {qIdx + 1}
                </span>
                <Badge variant="default">{q.type.toUpperCase()}</Badge>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={q.type}
                  onChange={(e) => handleTypeChange(qIdx, e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="mcq">MCQ (Single Choice)</option>
                  <option value="msq">MSQ (Multi-Select)</option>
                  <option value="numeric">Numeric</option>
                </select>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-medium text-slate-500">Pts:</span>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={q.points}
                    onChange={(e) =>
                      updateQuestion(qIdx, { points: e.target.value })
                    }
                    className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-900"
                  />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => removeQuestion(qIdx)}
                  className="text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>

            <CardBody className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Question Prompt (Rich Doc, LaTeX, Image/SVG, Video, Audio, PDF)
                </label>
                <Suspense
                  fallback={
                    <div className="rounded-lg border border-slate-200 p-4 text-xs text-slate-500">
                      Loading rich editor...
                    </div>
                  }
                >
                  <RichQuestionEditor
                    value={q.content_html || (q.text ? `<p>${q.text}</p>` : "")}
                    onChange={(html) =>
                      updateQuestion(qIdx, { content_html: html })
                    }
                    onPlainTextChange={(plain) =>
                      updateQuestion(qIdx, { text: plain })
                    }
                  />
                </Suspense>
              </div>

              {q.type === "numeric" ? (
                <Input
                  label="Correct Numeric Answer"
                  type="number"
                  step="any"
                  required
                  value={q.correct_answer}
                  onChange={(e) =>
                    updateQuestion(qIdx, { correct_answer: e.target.value })
                  }
                />
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Options ({q.type === "mcq" ? "Select 1 correct" : "Check all correct"})
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => addOption(qIdx)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Option
                    </Button>
                  </div>

                  {q.options.map((opt, oIdx) => (
                    <div
                      key={oIdx}
                      className="rounded-xl border border-slate-200 bg-slate-50/40 p-2.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type={q.type === "mcq" ? "radio" : "checkbox"}
                          name={`q-${q.id}-correct`}
                          checked={!!opt.correct}
                          onChange={(e) =>
                            updateOption(qIdx, oIdx, { correct: e.target.checked })
                          }
                          className="h-4 w-4 accent-indigo-600"
                          title="Mark as correct"
                        />

                        {opt.rich ? (
                          <div className="flex-1">
                            <Suspense fallback={<Spinner className="py-2" />}>
                              <RichQuestionEditor
                                compact
                                placeholder={`Rich option ${oIdx + 1}...`}
                                value={opt.html || (opt.option ? `<p>${opt.option}</p>` : "")}
                                onChange={(html) =>
                                  updateOption(qIdx, oIdx, { html })
                                }
                                onPlainTextChange={(plain) =>
                                  updateOption(qIdx, oIdx, { option: plain })
                                }
                              />
                            </Suspense>
                          </div>
                        ) : (
                          <input
                            type="text"
                            placeholder={`Option ${oIdx + 1}`}
                            value={opt.option}
                            onChange={(e) =>
                              updateOption(qIdx, oIdx, { option: e.target.value })
                            }
                            className="h-9 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                          />
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            updateOption(qIdx, oIdx, {
                              rich: !opt.rich,
                              html:
                                !opt.rich && !opt.html && opt.option
                                  ? `<p>${opt.option}</p>`
                                  : opt.html,
                            })
                          }
                          className={`rounded border px-2 py-1 text-[11px] font-semibold transition ${
                            opt.rich
                              ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                          }`}
                          title="Toggle rich text / math / image option"
                        >
                          {opt.rich ? "Rich" : "Math/Img"}
                        </button>

                        <button
                          type="button"
                          onClick={() => removeOption(qIdx, oIdx)}
                          className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          title="Remove option"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Optional Explanation Accordion */}
              <div className="border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() =>
                    updateQuestion(qIdx, {
                      showExplanation: !q.showExplanation,
                    })
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  {q.showExplanation ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                  {q.showExplanation
                    ? "Hide Post-Quiz Solution Explanation"
                    : "Add Post-Quiz Solution Explanation (optional)"}
                </button>

                {q.showExplanation && (
                  <div className="mt-2">
                    <Suspense fallback={<Spinner className="py-2" />}>
                      <RichQuestionEditor
                        compact
                        placeholder="Explain why the answer is right (shown during student review if enabled)..."
                        value={
                          q.explanation_html ||
                          (q.explanation ? `<p>${q.explanation}</p>` : "")
                        }
                        onChange={(html) =>
                          updateQuestion(qIdx, { explanation_html: html })
                        }
                        onPlainTextChange={(plain) =>
                          updateQuestion(qIdx, { explanation: plain })
                        }
                      />
                    </Suspense>
                  </div>
                )}
              </div>
            </CardBody>
          </Card>
        ))}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <Button type="button" variant="outline" onClick={addQuestion}>
            <Plus className="h-4 w-4" />
            Add Question
          </Button>
          <Button type="submit" size="lg" disabled={submitting}>
            {submitting ? "Creating Room..." : "Create Quiz & Open Host Lobby"}
          </Button>
        </div>
      </form>

      {/* Preview Modal */}
      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={`Student Preview (${quizName || "Untitled Quiz"})`}
        maxWidth="max-w-3xl"
      >
        <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
          {questions.map((q, idx) => (
            <div
              key={q.id}
              className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700">
                  Question {idx + 1} ({q.type.toUpperCase()})
                </span>
                <Badge variant="active">{q.points || 1} pts</Badge>
              </div>
              <RichContentRenderer html={q.content_html} text={q.text} />
              {q.type !== "numeric" && (
                <div className="space-y-1.5 pl-1">
                  {q.options.map((opt, oi) => (
                    <div
                      key={oi}
                      className={`rounded-lg border px-3 py-2 text-sm ${
                        opt.correct
                          ? "border-emerald-300 bg-emerald-50/60"
                          : "border-slate-200 bg-white"
                      }`}
                    >
                      <RichContentRenderer
                        html={opt.rich ? opt.html : ""}
                        text={opt.option || `Option ${oi + 1}`}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </Modal>
    </PageShell>
  );
}
