function triggerDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportQuizToJson(payload, filenameBase = "quizzer_export") {
  const safeName =
    String(filenameBase || "quizzer_export")
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "_")
      .replace(/^_|_$/g, "") || "quizzer_export";
  triggerDownload(
    JSON.stringify(payload, null, 2),
    `${safeName}.json`,
    "application/json;charset=utf-8;"
  );
}

export function downloadSampleCsvTemplate() {
  const rows = [
    "type,points,negative_points,prompt,option1,option2,option3,option4,correct,explanation",
    'mcq,5,1,"What is the time complexity of binary search?","O(1)","O(log n)","O(n)","O(n log n)","O(log n)","Halving the search space each step takes O(log n)."',
    'msq,4,0,"Which of the following are prime numbers?","2","3","4","9","2;3","2 and 3 have exactly two positive divisors."',
    'true_false,2,0,"HTTP is a stateless protocol.","True","False","","","True","Each HTTP request is independent unless state is layered above."',
    'numeric,3,0,"What is 15 * 4?","","","","","60","15 * 4 = 60."',
    'short_answer,5,0,"Name the capital city of Japan.","","","","","Tokyo;Tokyo City","Tokyo is Japan\'s capital."',
  ];
  triggerDownload(rows.join("\n"), "quizzer_import_template.csv", "text/csv;charset=utf-8;");
}

function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let cur = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cur);
      cur = "";
    } else if (ch === "\n" || (ch === "\r" && next === "\n")) {
      if (ch === "\r") i++;
      row.push(cur);
      rows.push(row);
      row = [];
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur.length > 0 || row.length > 0) {
    row.push(cur);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => String(cell).trim() !== ""));
}

function normalizeImportedQuestion(raw, fallbackId) {
  const type = String(raw.type || "mcq").trim().toLowerCase();
  const points = Number(raw.points) > 0 ? Number(raw.points) : 5;
  const negativePoints = Number(raw.negative_points) > 0 ? Number(raw.negative_points) : 0;
  const text = String(raw.text || raw.prompt || "").trim();
  const explanation = String(raw.explanation || "").trim();

  const base = {
    id: fallbackId,
    text,
    content_html: raw.content_html || (text ? `<p>${text}</p>` : ""),
    explanation,
    explanation_html: raw.explanation_html || (explanation ? `<p>${explanation}</p>` : ""),
    showExplanation: Boolean(explanation || raw.explanation_html),
    type,
    points,
    negative_points: negativePoints,
  };

  if (type === "numeric") {
    return {
      ...base,
      correct_answer: Number(raw.correct_answer ?? raw.correct ?? 0),
      tolerance: Number(raw.tolerance) > 0 ? Number(raw.tolerance) : 0,
      options: [],
    };
  }

  if (type === "short_answer") {
    const accepted = Array.isArray(raw.accepted_answers)
      ? raw.accepted_answers
      : String(raw.accepted_answers || raw.correct || "")
          .split(/[;,]/)
          .map((s) => s.trim())
          .filter(Boolean);
    return {
      ...base,
      accepted_answers: accepted,
      case_sensitive: Boolean(raw.case_sensitive),
      use_regex: Boolean(raw.use_regex),
      options: [],
    };
  }

  if (type === "true_false") {
    const correctLabel = String(
      raw.correct_answer ||
        (Array.isArray(raw.options) &&
          raw.options.find((o) => o.correct)?.option) ||
        raw.correct ||
        "True"
    ).trim();
    const isFalse = correctLabel.toLowerCase() === "false";
    return {
      ...base,
      options: [
        { option: "True", html: "", rich: false, correct: !isFalse },
        { option: "False", html: "", rich: false, correct: isFalse },
      ],
    };
  }

  const opts = Array.isArray(raw.options)
    ? raw.options.map((o) => ({
        option: String(o.option || "").trim(),
        html: o.html || "",
        rich: Boolean(o.html),
        correct: Boolean(o.correct),
      }))
    : [];

  return {
    ...base,
    partial_credit: Boolean(raw.partial_credit),
    options:
      opts.length >= 2
        ? opts
        : [
            { option: "Option 1", html: "", rich: false, correct: true },
            { option: "Option 2", html: "", rich: false, correct: false },
          ],
  };
}

export function parseImportedQuestions(rawText, format = "auto") {
  const trimmed = String(rawText || "").trim();
  if (!trimmed) {
    return { questions: [], warnings: ["Input is empty."] };
  }

  const warnings = [];
  const tryJson =
    format === "json" ||
    (format === "auto" && (trimmed.startsWith("{") || trimmed.startsWith("[")));

  if (tryJson) {
    const parsed = JSON.parse(trimmed);
    const list = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.questions)
      ? parsed.questions
      : null;
    if (!list) {
      throw new Error("JSON must be an array of questions or { questions: [...] }");
    }
    const questions = list.map((q, idx) => normalizeImportedQuestion(q, idx + 1));
    return { questions, warnings };
  }

  // CSV parsing
  const rows = parseCsvRows(trimmed);
  if (rows.length < 2) {
    throw new Error("CSV must contain a header row and at least one question row");
  }
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const idxMap = Object.fromEntries(headers.map((h, idx) => [h, idx]));
  const getCol = (row, name) =>
    idxMap[name] !== undefined ? String(row[idxMap[name]] || "").trim() : "";

  const questions = [];
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const prompt = getCol(row, "prompt") || getCol(row, "text");
    if (!prompt) {
      warnings.push(`Row ${r + 1} skipped: empty prompt`);
      continue;
    }
    const type = (getCol(row, "type") || "mcq").toLowerCase();
    const correctRaw = getCol(row, "correct") || getCol(row, "correct_answer");

    if (type === "numeric" || type === "short_answer" || type === "true_false") {
      questions.push(
        normalizeImportedQuestion(
          {
            type,
            points: getCol(row, "points"),
            negative_points: getCol(row, "negative_points"),
            prompt,
            correct: correctRaw,
            explanation: getCol(row, "explanation"),
          },
          questions.length + 1
        )
      );
    } else {
      const correctTokens = correctRaw
        .split(/[;|]/)
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      const optCols = [
        getCol(row, "option1"),
        getCol(row, "option2"),
        getCol(row, "option3"),
        getCol(row, "option4"),
      ].filter(Boolean);

      const options = optCols.map((optText, oIdx) => ({
        option: optText,
        correct:
          correctTokens.includes(optText.toLowerCase()) ||
          correctTokens.includes(String(oIdx + 1)),
      }));
      if (options.length >= 2 && !options.some((o) => o.correct)) {
        options[0].correct = true;
        warnings.push(`Row ${r + 1}: no matching 'correct' label found; defaulted Option 1`);
      }
      questions.push(
        normalizeImportedQuestion(
          {
            type,
            points: getCol(row, "points"),
            negative_points: getCol(row, "negative_points"),
            prompt,
            options,
            explanation: getCol(row, "explanation"),
          },
          questions.length + 1
        )
      );
    }
  }

  return { questions, warnings };
}
