import { Suspense, lazy, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  FileUp,
  Library,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage, questionBankAPI, quizAPI } from "@/services/api";
import {
  downloadSampleCsvTemplate,
  exportQuizToJson,
  parseImportedQuestions,
} from "@/lib/quizImportExport";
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
  negative_points: 0,
  partial_credit: false,
  tolerance: 0,
  accepted_answers: [],
  case_sensitive: false,
  use_regex: false,
  options: [
    { option: "", html: "", rich: false, correct: true },
    { option: "", html: "", rich: false, correct: false },
    { option: "", html: "", rich: false, correct: false },
    { option: "", html: "", rich: false, correct: false },
  ],
  correct_answer: 0,
});

function hydrateQuestionFromApi(q, idx) {
  const type = String(q.type || "mcq").toLowerCase();
  const options = Array.isArray(q.options)
    ? q.options.map((o) => ({
        option: o.option || "",
        html: o.html || "",
        rich: Boolean(o.html),
        correct: Boolean(o.correct),
      }))
    : type === "true_false"
    ? [
        { option: "True", html: "", rich: false, correct: true },
        { option: "False", html: "", rich: false, correct: false },
      ]
    : [];

  return {
    id: q.id || idx + 1,
    text: q.text || "",
    content_html: q.content_html || "",
    explanation: q.explanation || "",
    explanation_html: q.explanation_html || "",
    showExplanation: Boolean(q.explanation || q.explanation_html),
    type,
    points: q.points ?? 5,
    negative_points: q.negative_points ?? 0,
    partial_credit: Boolean(q.partial_credit),
    tolerance: q.tolerance ?? 0,
    accepted_answers: Array.isArray(q.accepted_answers)
      ? q.accepted_answers
      : [],
    case_sensitive: Boolean(q.case_sensitive),
    use_regex: Boolean(q.use_regex),
    options,
    correct_answer: q.correct_answer ?? 0,
  };
}

const SAMPLE_QUIZ = {
  title: "STEM & Full-Stack Mastery Sample",
  course: "CS-204",
  tags: "calculus,http,algorithms",
  duration: 180,
  questions: [
    {
      ...makeEmptyQuestion(1),
      id: 1,
      text: "Evaluate the definite integral: ∫_0^1 x^2 dx",
      content_html:
        '<p>Evaluate the definite integral: <span data-type="math" data-latex="\\int_{0}^{1} x^{2}\\,dx" data-display="false"></span></p>',
      explanation:
        "The antiderivative of x^2 is x^3 / 3. Evaluating from 0 to 1 gives 1/3.",
      explanation_html:
        '<p>The antiderivative of <span data-type="math" data-latex="x^{2}" data-display="false"></span> is <span data-type="math" data-latex="\\frac{x^{3}}{3}" data-display="false"></span>. Evaluating from 0 to 1 yields <span data-type="math" data-latex="\\frac{1}{3}" data-display="false"></span>.</p>',
      showExplanation: true,
      type: "mcq",
      points: 5,
      options: [
        {
          option: "1/2",
          html: '<p><span data-type="math" data-latex="\\frac{1}{2}" data-display="false"></span></p>',
          rich: true,
          correct: false,
        },
        {
          option: "1/3",
          html: '<p><span data-type="math" data-latex="\\frac{1}{3}" data-display="false"></span></p>',
          rich: true,
          correct: true,
        },
        {
          option: "2/3",
          html: '<p><span data-type="math" data-latex="\\frac{2}{3}" data-display="false"></span></p>',
          rich: true,
          correct: false,
        },
        { option: "1", html: "<p>1</p>", rich: false, correct: false },
      ],
    },
    {
      ...makeEmptyQuestion(2),
      id: 2,
      text: "HTTP is a stateless application-layer protocol.",
      content_html: "<p>HTTP is a stateless application-layer protocol.</p>",
      explanation: "Each HTTP request is independent without session cookies/tokens.",
      explanation_html: "<p>HTTP itself does not retain state across requests.</p>",
      showExplanation: true,
      type: "true_false",
      points: 2,
      options: [
        { option: "True", html: "", rich: false, correct: true },
        { option: "False", html: "", rich: false, correct: false },
      ],
    },
    {
      ...makeEmptyQuestion(3),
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
    {
      ...makeEmptyQuestion(4),
      id: 4,
      text: "Name the protocol used to upgrade an HTTP connection for full-duplex realtime messaging.",
      content_html:
        "<p>Name the protocol used to upgrade an HTTP connection for full-duplex realtime messaging.</p>",
      explanation: "WebSocket (RFC 6455) upgrades HTTP to persistent bidirectional framing.",
      explanation_html: "<p><strong>WebSocket</strong> enables full-duplex communication.</p>",
      showExplanation: true,
      type: "short_answer",
      points: 4,
      accepted_answers: ["WebSocket", "WebSockets", "ws"],
      options: [],
    },
  ],
};

function toDateTimeLocal(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export default function CreateQuiz() {
  const { id: editQuizId } = useParams();
  const isEditMode = Boolean(editQuizId);
  const navigate = useNavigate();

  const [hydrating, setHydrating] = useState(isEditMode);
  const [quizName, setQuizName] = useState("");
  const [course, setCourse] = useState("");
  const [tags, setTags] = useState("");
  const [accessPasscode, setAccessPasscode] = useState("");
  const [scheduledStartAt, setScheduledStartAt] = useState("");
  const [duration, setDuration] = useState(120);

  const [settings, setSettings] = useState({
    allow_student_review: true,
    show_correct_answers: true,
    show_explanations: true,
    show_leaderboard: true,
    shuffle_questions: false,
    shuffle_options: false,
    track_tab_switches: false,
    disable_copy_paste: false,
    pacing_mode: "self_paced",
    per_question_seconds: 0,
  });

  const [questions, setQuestions] = useState([makeEmptyQuestion(1)]);
  const [submitting, setSubmitting] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  // Bulk Import Modal
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState("");
  const [importMode, setImportMode] = useState("append");

  // Question Bank Modal
  const [bankOpen, setBankOpen] = useState(false);
  const [bankItems, setBankItems] = useState([]);
  const [bankLoading, setBankLoading] = useState(false);

  useEffect(() => {
    if (!isEditMode) return;
    let active = true;
    const loadExisting = async () => {
      try {
        const res = await quizAPI.getQuizDetail(editQuizId);
        if (!active) return;
        const ev = res.data?.quiz_event;
        const qj = res.data?.quiz_json;
        if (ev) {
          setQuizName(ev.quiz_event_name || "");
          setCourse(ev.course || "");
          setTags(ev.tags || "");
          setAccessPasscode(ev.access_passcode || "");
          setScheduledStartAt(toDateTimeLocal(ev.scheduled_start_at));
        }
        if (qj) {
          setDuration(qj.duration || 120);
          if (qj.settings) {
            setSettings((prev) => ({ ...prev, ...qj.settings }));
          }
          if (Array.isArray(qj.questions) && qj.questions.length > 0) {
            setQuestions(qj.questions.map((q, idx) => hydrateQuestionFromApi(q, idx)));
          }
        }
      } catch (err) {
        toast.error(getErrorMessage(err, "Failed to load quiz for editing"));
      } finally {
        if (active) setHydrating(false);
      }
    };
    loadExisting();
    return () => {
      active = false;
    };
  }, [editQuizId, isEditMode]);

  const loadSample = () => {
    setQuizName(SAMPLE_QUIZ.title);
    setCourse(SAMPLE_QUIZ.course);
    setTags(SAMPLE_QUIZ.tags);
    setDuration(SAMPLE_QUIZ.duration);
    setQuestions(JSON.parse(JSON.stringify(SAMPLE_QUIZ.questions)));
    toast.info("Loaded rich sample quiz");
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
    if (newType === "numeric" || newType === "short_answer") {
      updateQuestion(idx, {
        type: newType,
        options: [],
        accepted_answers:
          newType === "short_answer" && cur.accepted_answers?.length
            ? cur.accepted_answers
            : [],
      });
      return;
    }
    if (newType === "true_false") {
      updateQuestion(idx, {
        type: "true_false",
        options: [
          { option: "True", html: "", rich: false, correct: true },
          { option: "False", html: "", rich: false, correct: false },
        ],
      });
      return;
    }
    const baseOpts =
      cur.options && cur.options.length >= 2 && cur.type !== "true_false"
        ? cur.options
        : [
            { option: "", html: "", rich: false, correct: true },
            { option: "", html: "", rich: false, correct: false },
            { option: "", html: "", rich: false, correct: false },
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
        if ((q.type === "mcq" || q.type === "true_false") && patch.correct === true) {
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

  const buildFormattedQuestions = () => {
    const formattedQuestions = [];
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const plainPrompt =
        (q.text || "").trim() || stripHtmlClient(q.content_html);
      const hasMediaBlock =
        q.content_html && q.content_html.includes('data-type="quiz-media"');

      if (!plainPrompt && !hasMediaBlock) {
        toast.error(`Question ${i + 1} needs prompt text or media`);
        return null;
      }
      const promptFallback = plainPrompt || `Question ${i + 1}`;

      const pts = Number(q.points);
      if (!Number.isFinite(pts) || pts <= 0) {
        toast.error(`Question ${i + 1} points must be > 0`);
        return null;
      }
      const negPts = Number(q.negative_points) > 0 ? Number(q.negative_points) : 0;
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
        ...(negPts > 0 ? { negative_points: negPts } : {}),
      };

      if (q.type === "numeric") {
        const num = Number(q.correct_answer);
        if (!Number.isFinite(num)) {
          toast.error(`Question ${i + 1} needs a valid numeric answer`);
          return null;
        }
        const tol = Number(q.tolerance) > 0 ? Number(q.tolerance) : 0;
        formattedQuestions.push({
          ...baseQ,
          correct_answer: num,
          ...(tol > 0 ? { tolerance: tol } : {}),
        });
      } else if (q.type === "short_answer") {
        const accepted = (Array.isArray(q.accepted_answers) ? q.accepted_answers : [])
          .map((s) => String(s).trim())
          .filter(Boolean);
        if (accepted.length === 0) {
          toast.error(`Question ${i + 1} needs at least one accepted short answer`);
          return null;
        }
        formattedQuestions.push({
          ...baseQ,
          accepted_answers: accepted,
          case_sensitive: Boolean(q.case_sensitive),
          use_regex: Boolean(q.use_regex),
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
          return null;
        }
        if (!cleanedOpts.some((o) => o.correct)) {
          toast.error(`Question ${i + 1} must have at least one correct option`);
          return null;
        }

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
          ...(q.type === "msq" && q.partial_credit ? { partial_credit: true } : {}),
          options: cleanedOpts,
        });
      }
    }
    return formattedQuestions;
  };

  const handleSaveQuiz = async (targetStatus) => {
    if (!quizName.trim()) {
      toast.error("Quiz title is required");
      return;
    }
    if (Number(duration) <= 0) {
      toast.error("Duration must be greater than 0 seconds");
      return;
    }

    const formattedQuestions = buildFormattedQuestions();
    if (!formattedQuestions) return;

    const scheduledIso = scheduledStartAt
      ? new Date(scheduledStartAt).toISOString()
      : "";

    const payload = {
      quiz_event_name: quizName.trim(),
      status: targetStatus,
      publish: targetStatus === "pending",
      course: course.trim(),
      tags: tags.trim(),
      access_passcode: accessPasscode.trim(),
      scheduled_start_at: scheduledIso,
      quiz_json: {
        duration: Number(duration),
        status: targetStatus,
        settings,
        questions: formattedQuestions,
      },
    };

    setSubmitting(true);
    try {
      const res = isEditMode
        ? await quizAPI.updateQuiz(editQuizId, payload)
        : await quizAPI.createQuiz(payload);
      const createdId =
        res.data?.quiz_event?.ID ?? res.data?.quiz_event?.id ?? editQuizId;

      if (targetStatus === "draft") {
        toast.success("Saved quiz as draft");
        navigate("/teacher/dashboard");
      } else {
        toast.success(`Quiz published! Channel code: ${res.data?.channel_code}`);
        navigate(`/teacher/quiz/${createdId}/host`);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save quiz"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveToBank = async (q) => {
    const plain = (q.text || "").trim() || stripHtmlClient(q.content_html);
    if (!plain) {
      toast.error("Add prompt text before saving to Question Bank");
      return;
    }
    try {
      await questionBankAPI.create({
        title: plain.slice(0, 120),
        course: course.trim(),
        tags: tags.trim(),
        question_json: q,
      });
      toast.success("Question saved to your Question Bank");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save question"));
    }
  };

  const openBankModal = async () => {
    setBankOpen(true);
    setBankLoading(true);
    try {
      const res = await questionBankAPI.list();
      setBankItems(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load Question Bank"));
    } finally {
      setBankLoading(false);
    }
  };

  const addQuestionFromBank = (bankItem) => {
    const qJson = bankItem.question_json || {};
    const nextId =
      questions.length > 0 ? Math.max(...questions.map((x) => x.id)) + 1 : 1;
    setQuestions((prev) => [
      ...prev,
      hydrateQuestionFromApi({ ...qJson, id: nextId }, prev.length),
    ]);
    toast.success(`Added "${bankItem.title}"`);
  };

  const handleApplyImport = () => {
    try {
      const { questions: parsed, warnings } = parseImportedQuestions(importText);
      if (parsed.length === 0) {
        toast.error("No valid questions parsed");
        return;
      }
      if (importMode === "replace") {
        setQuestions(parsed);
      } else {
        const maxId =
          questions.length > 0 ? Math.max(...questions.map((q) => q.id)) : 0;
        const shifted = parsed.map((q, idx) => ({ ...q, id: maxId + idx + 1 }));
        setQuestions((prev) => [...prev, ...shifted]);
      }
      if (warnings.length > 0) {
        toast.warning(warnings[0]);
      }
      toast.success(`Imported ${parsed.length} question(s)`);
      setImportOpen(false);
      setImportText("");
    } catch (err) {
      toast.error(err.message || "Failed to parse import");
    }
  };

  const handleExportCurrentJson = () => {
    const formatted = buildFormattedQuestions() || questions;
    exportQuizToJson(
      {
        quiz_event_name: quizName || "Untitled Quiz",
        course,
        tags,
        duration: Number(duration),
        settings,
        questions: formatted,
      },
      quizName || "quiz_export"
    );
  };

  if (hydrating) {
    return (
      <PageShell maxWidth="max-w-5xl">
        <Spinner label="Loading quiz editor..." className="py-16" />
      </PageShell>
    );
  }

  return (
    <PageShell maxWidth="max-w-5xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isEditMode ? "Edit Quiz Event" : "Create New Quiz"}
          </h1>
          <p className="text-sm text-slate-500">
            Rich document studio with LaTeX, multimedia, flexible scoring, and bulk import
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={openBankModal}>
            <Library className="h-4 w-4 text-indigo-600" />
            Question Bank
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setImportOpen(true)}
          >
            <FileUp className="h-4 w-4 text-emerald-600" />
            Import
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportCurrentJson}
          >
            <Download className="h-4 w-4" />
            Export JSON
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setPreviewOpen(true)}
          >
            <Eye className="h-4 w-4 text-indigo-600" />
            Preview
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={loadSample}>
            <Sparkles className="h-4 w-4 text-amber-500" />
            Sample
          </Button>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSaveQuiz("pending");
        }}
        className="space-y-6"
      >
        {/* General & Assessment Settings */}
        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold text-slate-900">
              Event Metadata, Access & Exam Integrity
            </h2>
          </CardHeader>
          <CardBody className="space-y-5">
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

            <div className="grid gap-4 sm:grid-cols-4">
              <Input
                label="Course / Subject"
                placeholder="e.g. CS-204"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
              />
              <Input
                label="Tags (comma-separated)"
                placeholder="e.g. midterm,trees"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
              />
              <Input
                label="Room Passcode (optional)"
                placeholder="Blank = open via code"
                value={accessPasscode}
                onChange={(e) => setAccessPasscode(e.target.value)}
              />
              <Input
                label="Scheduled Start (optional)"
                type="datetime-local"
                value={scheduledStartAt}
                onChange={(e) => setScheduledStartAt(e.target.value)}
              />
            </div>

            <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
              <div className="space-y-1 sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Delivery Mode
                </label>
                <div className="flex flex-wrap gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium">
                    <input
                      type="radio"
                      name="pacing_mode"
                      checked={settings.pacing_mode !== "host_paced"}
                      onChange={() =>
                        setSettings((s) => ({ ...s, pacing_mode: "self_paced" }))
                      }
                      className="accent-indigo-600"
                    />
                    Self-Paced (Students navigate freely under global timer)
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium">
                    <input
                      type="radio"
                      name="pacing_mode"
                      checked={settings.pacing_mode === "host_paced"}
                      onChange={() =>
                        setSettings((s) => ({ ...s, pacing_mode: "host_paced" }))
                      }
                      className="accent-indigo-600"
                    />
                    Host-Paced (Live presentation: instructor advances questions)
                  </label>
                </div>
              </div>

              {[
                {
                  key: "allow_student_review",
                  title: "Allow post-quiz student answer review",
                  desc: "Students see right/wrong questions after completion",
                },
                {
                  key: "show_correct_answers",
                  title: "Show correct answers in review",
                  desc: "Reveal answer keys during post-quiz review",
                },
                {
                  key: "show_explanations",
                  title: "Show solution explanations",
                  desc: "Display rich worked explanations after completion",
                },
                {
                  key: "show_leaderboard",
                  title: "Show full class leaderboard",
                  desc: "Turn off to show students only their own score & rank",
                },
                {
                  key: "shuffle_questions",
                  title: "Shuffle question order per student",
                  desc: "Deterministic per student across refreshes",
                },
                {
                  key: "shuffle_options",
                  title: "Shuffle MCQ/MSQ option order",
                  desc: "Deterministic option permutation per student",
                },
                {
                  key: "track_tab_switches",
                  title: "Track tab switches & focus loss",
                  desc: "Alerts host live in room when students switch tabs",
                },
                {
                  key: "disable_copy_paste",
                  title: "Restrict copy/paste & right-click",
                  desc: "Deters copying question text during active quizzes",
                },
              ].map((opt) => (
                <label key={opt.key} className="flex items-start gap-2.5 text-sm">
                  <input
                    type="checkbox"
                    checked={Boolean(settings[opt.key])}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, [opt.key]: e.target.checked }))
                    }
                    className="mt-1 h-4 w-4 accent-indigo-600"
                  />
                  <span>
                    <span className="block font-medium text-slate-800">
                      {opt.title}
                    </span>
                    <span className="text-xs text-slate-500">{opt.desc}</span>
                  </span>
                </label>
              ))}
            </div>
          </CardBody>
        </Card>

        {/* Questions List */}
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
                  <option value="true_false">True / False</option>
                  <option value="numeric">Numeric</option>
                  <option value="short_answer">Short Answer</option>
                </select>
                <div className="flex items-center gap-1">
                  <span className="text-xs font-medium text-slate-500">Pts:</span>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={q.points}
                    onChange={(e) =>
                      updateQuestion(qIdx, { points: e.target.value })
                    }
                    className="w-14 rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-900"
                  />
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-xs font-medium text-red-500" title="Marks deducted if answered wrong">
                    -Neg:
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={q.negative_points || 0}
                    onChange={(e) =>
                      updateQuestion(qIdx, { negative_points: e.target.value })
                    }
                    className="w-14 rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-900"
                  />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleSaveToBank(q)}
                  title="Save question to Question Bank"
                >
                  <BookmarkPlus className="h-4 w-4 text-indigo-600" />
                </Button>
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

              {q.type === "numeric" && (
                <div className="grid gap-4 sm:grid-cols-2">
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
                  <Input
                    label="Accepted Tolerance (±, optional)"
                    type="number"
                    min={0}
                    step="any"
                    value={q.tolerance ?? 0}
                    onChange={(e) =>
                      updateQuestion(qIdx, { tolerance: e.target.value })
                    }
                  />
                </div>
              )}

              {q.type === "short_answer" && (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
                  <Input
                    label="Accepted Answers (separate multiple answers with ; )"
                    placeholder="e.g. Tokyo; Tokyo City"
                    value={(q.accepted_answers || []).join("; ")}
                    onChange={(e) =>
                      updateQuestion(qIdx, {
                        accepted_answers: e.target.value
                          .split(";")
                          .map((s) => s.trimStart()),
                      })
                    }
                  />
                  <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-700">
                    <label className="inline-flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={Boolean(q.case_sensitive)}
                        onChange={(e) =>
                          updateQuestion(qIdx, { case_sensitive: e.target.checked })
                        }
                        className="accent-indigo-600"
                      />
                      Case sensitive match
                    </label>
                    <label className="inline-flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={Boolean(q.use_regex)}
                        onChange={(e) =>
                          updateQuestion(qIdx, { use_regex: e.target.checked })
                        }
                        className="accent-indigo-600"
                      />
                      Treat accepted strings as Regular Expressions
                    </label>
                  </div>
                </div>
              )}

              {(q.type === "mcq" || q.type === "msq" || q.type === "true_false") && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Options (
                      {q.type === "msq" ? "Check all correct" : "Select 1 correct"})
                    </span>
                    <div className="flex items-center gap-3">
                      {q.type === "msq" && (
                        <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                          <input
                            type="checkbox"
                            checked={Boolean(q.partial_credit)}
                            onChange={(e) =>
                              updateQuestion(qIdx, {
                                partial_credit: e.target.checked,
                              })
                            }
                            className="accent-indigo-600"
                          />
                          Partial credit
                        </label>
                      )}
                      {q.type !== "true_false" && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => addOption(qIdx)}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add Option
                        </Button>
                      )}
                    </div>
                  </div>

                  {q.options.map((opt, oIdx) => (
                    <div
                      key={oIdx}
                      className="rounded-xl border border-slate-200 bg-slate-50/40 p-2.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type={q.type === "msq" ? "checkbox" : "radio"}
                          name={`q-${q.id}-correct`}
                          checked={!!opt.correct}
                          onChange={(e) =>
                            updateOption(qIdx, oIdx, { correct: e.target.checked })
                          }
                          className="h-4 w-4 accent-indigo-600"
                        />

                        {opt.rich ? (
                          <div className="flex-1">
                            <Suspense fallback={<Spinner className="py-2" />}>
                              <RichQuestionEditor
                                compact
                                placeholder={`Rich option ${oIdx + 1}...`}
                                value={
                                  opt.html ||
                                  (opt.option ? `<p>${opt.option}</p>` : "")
                                }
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
                            readOnly={q.type === "true_false"}
                            placeholder={`Option ${oIdx + 1}`}
                            value={opt.option}
                            onChange={(e) =>
                              updateOption(qIdx, oIdx, { option: e.target.value })
                            }
                            className="h-9 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                          />
                        )}

                        {q.type !== "true_false" && (
                          <>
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
                            >
                              {opt.rich ? "Rich" : "Math/Img"}
                            </button>
                            <button
                              type="button"
                              onClick={() => removeOption(qIdx, oIdx)}
                              className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Explanation */}
              <div className="border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() =>
                    updateQuestion(qIdx, { showExplanation: !q.showExplanation })
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  {q.showExplanation ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                  {q.showExplanation
                    ? "Hide Solution Explanation"
                    : "Add Post-Quiz Solution Explanation (optional)"}
                </button>

                {q.showExplanation && (
                  <div className="mt-2">
                    <Suspense fallback={<Spinner className="py-2" />}>
                      <RichQuestionEditor
                        compact
                        placeholder="Explain the solution..."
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
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={submitting}
              onClick={() => handleSaveQuiz("draft")}
            >
              <Save className="h-4 w-4" />
              Save as Draft
            </Button>
            <Button type="submit" size="lg" disabled={submitting}>
              {submitting
                ? "Publishing..."
                : isEditMode
                ? "Save & Open Host Lobby"
                : "Publish & Open Host Lobby"}
            </Button>
          </div>
        </div>
      </form>

      {/* Import Modal */}
      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Bulk Import Questions (JSON / CSV)"
        maxWidth="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span>Upload or paste Quizzer JSON or CSV rows:</span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={downloadSampleCsvTemplate}
              >
                <Download className="h-3.5 w-3.5" />
                CSV Template
              </Button>
              <label className="cursor-pointer rounded-lg bg-slate-100 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-200">
                Choose File
                <input
                  type="file"
                  accept=".json,.csv,.txt"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (!f) return;
                    setImportText(await f.text());
                  }}
                />
              </label>
            </div>
          </div>

          <textarea
            rows={8}
            placeholder="Paste CSV rows or JSON array here..."
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            className="w-full rounded-lg border border-slate-300 p-3 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-4 text-xs font-medium text-slate-700">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="radio"
                  checked={importMode === "append"}
                  onChange={() => setImportMode("append")}
                  className="accent-indigo-600"
                />
                Append to quiz
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="radio"
                  checked={importMode === "replace"}
                  onChange={() => setImportMode("replace")}
                  className="accent-indigo-600"
                />
                Replace existing questions
              </label>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setImportOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={handleApplyImport}>
                Import Questions
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      {/* Question Bank Picker Modal */}
      <Modal
        open={bankOpen}
        onClose={() => setBankOpen(false)}
        title="Insert From Question Bank"
        maxWidth="max-w-2xl"
      >
        {bankLoading ? (
          <Spinner label="Loading saved questions..." className="py-10" />
        ) : bankItems.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No saved questions yet. Click the bookmark icon on any question card to save it here.
          </p>
        ) : (
          <div className="max-h-[65vh] space-y-2.5 overflow-y-auto pr-1">
            {bankItems.map((item) => (
              <div
                key={item.ID ?? item.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge variant="default">{item.question_type}</Badge>
                    {item.course && (
                      <span className="text-xs font-semibold text-indigo-600">
                        {item.course}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 truncate text-sm font-medium text-slate-900">
                    {item.title}
                  </p>
                </div>
                <Button size="sm" onClick={() => addQuestionFromBank(item)}>
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
              </div>
            ))}
          </div>
        )}
      </Modal>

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
              className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700">
                  Question {idx + 1} ({q.type.toUpperCase()})
                </span>
                <Badge variant="active">{q.points || 1} pts</Badge>
              </div>
              <RichContentRenderer html={q.content_html} text={q.text} />
              {(q.type === "mcq" || q.type === "msq" || q.type === "true_false") && (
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
