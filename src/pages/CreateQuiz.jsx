import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage, quizAPI } from "@/services/api";
import PageShell from "@/components/layout/PageShell";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";

const makeEmptyQuestion = (id) => ({
  id,
  text: "",
  type: "mcq",
  points: 5,
  options: [
    { option: "", correct: true },
    { option: "", correct: false },
    { option: "", correct: false },
    { option: "", correct: false },
  ],
  correct_answer: 0,
});

const SAMPLE_QUIZ = {
  title: "General Computer Science & Math",
  duration: 120,
  questions: [
    {
      id: 1,
      text: "Which protocol provides full-duplex communication over a single TCP connection?",
      type: "mcq",
      points: 5,
      options: [
        { option: "WebSocket", correct: true },
        { option: "HTTP/1.0", correct: false },
        { option: "SMTP", correct: false },
        { option: "FTP", correct: false },
      ],
      correct_answer: 0,
    },
    {
      id: 2,
      text: "Select all prime numbers below:",
      type: "msq",
      points: 4,
      options: [
        { option: "2", correct: true },
        { option: "7", correct: true },
        { option: "9", correct: false },
        { option: "15", correct: false },
      ],
      correct_answer: 0,
    },
    {
      id: 3,
      text: "What is 12 * 8?",
      type: "numeric",
      points: 3,
      options: [],
      correct_answer: 96,
    },
  ],
};

export default function CreateQuiz() {
  const navigate = useNavigate();

  const [quizName, setQuizName] = useState("");
  const [duration, setDuration] = useState(120);
  const [questions, setQuestions] = useState([makeEmptyQuestion(1)]);
  const [submitting, setSubmitting] = useState(false);

  const loadSample = () => {
    setQuizName(SAMPLE_QUIZ.title);
    setDuration(SAMPLE_QUIZ.duration);
    setQuestions(JSON.parse(JSON.stringify(SAMPLE_QUIZ.questions)));
    toast.info("Loaded sample 3-question quiz");
  };

  const addQuestion = () => {
    const nextId = questions.length > 0 ? Math.max(...questions.map((q) => q.id)) + 1 : 1;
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
    setQuestions(questions.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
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
            { option: "", correct: true },
            { option: "", correct: false },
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
    const q = questions[qIdx];
    let nextOpts = q.options.map((o, i) => (i === oIdx ? { ...o, ...patch } : o));
    if (q.type === "mcq" && patch.correct === true) {
      nextOpts = nextOpts.map((o, i) => ({ ...o, correct: i === oIdx }));
    }
    updateQuestion(qIdx, { options: nextOpts });
  };

  const addOption = (qIdx) => {
    const q = questions[qIdx];
    updateQuestion(qIdx, {
      options: [...q.options, { option: "", correct: false }],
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
      if (!q.text.trim()) {
        toast.error(`Question ${i + 1} needs prompt text`);
        return;
      }
      const pts = Number(q.points);
      if (!Number.isFinite(pts) || pts <= 0) {
        toast.error(`Question ${i + 1} points must be > 0`);
        return;
      }

      if (q.type === "numeric") {
        const num = Number(q.correct_answer);
        if (!Number.isFinite(num)) {
          toast.error(`Question ${i + 1} needs a valid numeric answer`);
          return;
        }
        formattedQuestions.push({
          id: i + 1,
          text: q.text.trim(),
          type: "numeric",
          points: pts,
          correct_answer: num,
        });
      } else {
        const cleanedOpts = q.options
          .map((o) => ({ option: o.option.trim(), correct: !!o.correct }))
          .filter((o) => o.option !== "");
        if (cleanedOpts.length < 2) {
          toast.error(`Question ${i + 1} needs at least 2 non-empty options`);
          return;
        }
        if (!cleanedOpts.some((o) => o.correct)) {
          toast.error(`Question ${i + 1} must have at least one correct option`);
          return;
        }
        formattedQuestions.push({
          id: i + 1,
          text: q.text.trim(),
          type: q.type,
          points: pts,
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
          questions: formattedQuestions,
        },
      });
      const createdId = res.data?.quiz_event?.ID;
      toast.success(`Quiz created! Channel code: ${res.data?.channel_code}`);
      navigate(`/teacher/quiz/${createdId}/host`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to create quiz"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageShell maxWidth="max-w-4xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Create New Quiz</h1>
          <p className="text-sm text-slate-500">
            Author MCQ, MSQ, and Numeric questions with custom point weights
          </p>
        </div>
        <Button variant="outline" onClick={loadSample}>
          <Sparkles className="h-4 w-4 text-amber-500" />
          Load Sample Quiz
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold text-slate-900">
              Event Settings
            </h2>
          </CardHeader>
          <CardBody className="grid gap-4 sm:grid-cols-3">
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
          </CardBody>
        </Card>

        {questions.map((q, qIdx) => (
          <Card key={q.id}>
            <CardHeader className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-bold text-slate-700">
                Question {qIdx + 1}
              </span>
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
              <Input
                label="Question Prompt"
                required
                placeholder="Enter your question..."
                value={q.text}
                onChange={(e) => updateQuestion(qIdx, { text: e.target.value })}
              />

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
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Options ({q.type === "mcq" ? "Select 1 correct" : "Check all correct"})
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => addOption(qIdx)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Option
                    </Button>
                  </div>

                  {q.options.map((opt, oIdx) => (
                    <div key={oIdx} className="flex items-center gap-2.5">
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
                      <input
                        type="text"
                        placeholder={`Option ${oIdx + 1}`}
                        value={opt.option}
                        onChange={(e) =>
                          updateOption(qIdx, oIdx, { option: e.target.value })
                        }
                        className="h-9 flex-1 rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => removeOption(qIdx, oIdx)}
                        className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        title="Remove option"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        ))}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <Button variant="outline" onClick={addQuestion}>
            <Plus className="h-4 w-4" />
            Add Question
          </Button>
          <Button type="submit" size="lg" disabled={submitting}>
            {submitting ? "Creating Room..." : "Create Quiz & Open Host Lobby"}
          </Button>
        </div>
      </form>
    </PageShell>
  );
}
