
//src/services/ai.service.js

const {
  GEMINI_MODEL,
  isGeminiConfigured,
  getGeminiClient
} = require("../config/gemini");
const { MODULE_STATUS } = require("../constants/moduleStatus");
const AppError = require("../utils/appError");

const AI_HASHTAG_BY_STATUS = Object.freeze({
  [MODULE_STATUS.HEALTHY]: "#HealthyModule",
  [MODULE_STATUS.SERVICE_DUE]: "#ServiceDue",
  [MODULE_STATUS.URGENT]: "#HardwareUrgent"
});

const RESPONSE_SCHEMA = Object.freeze({
  type: "object",
  properties: {
    issue: { type: "string" },
    action: { type: "string" }
  },
  required: ["issue", "action"]
});

function normalizeNumber(value) {
  if (value === null || typeof value === "undefined" || value === "") {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeString(value) {
  if (value === null || typeof value === "undefined") {
    return "";
  }

  return String(value).trim();
}

function capitalizeFirst(text) {
  const value = normalizeString(text);
  if (!value) return "";
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function lowerFirst(text) {
  const value = normalizeString(text);
  if (!value) return "";
  return value.charAt(0).toLowerCase() + value.slice(1);
}

function stripTrailingPunctuation(text) {
  return normalizeString(text).replace(/[.!,;:\s]+$/g, "").trim();
}

function validateInput(input) {
  if (!input || typeof input !== "object") {
    throw new AppError("AI input payload is required", 400);
  }

  const backendStatus = normalizeString(input.backendStatus).toUpperCase();

  if (!Object.values(MODULE_STATUS).includes(backendStatus)) {
    throw new AppError("Invalid backendStatus", 400);
  }

  const moduleId = normalizeString(input.moduleId);
  const rawLog = normalizeString(input.rawLog);

  if (!moduleId) {
    throw new AppError("moduleId is required", 400);
  }

  if (!rawLog) {
    throw new AppError("rawLog is required", 400);
  }

  return {
    moduleId,
    rawLog,
    temperature: normalizeNumber(input.temperature),
    fanRpm: normalizeNumber(input.fanRpm),
    errorCount: normalizeNumber(input.errorCount),
    location: normalizeString(input.location),
    backendStatus,
    riskReasons: Array.isArray(input.riskReasons)
      ? input.riskReasons.map((item) => String(item).trim()).filter(Boolean)
      : []
  };
}

function buildSystemInstruction() {
  return `
You are helping a maintenance backend generate a short manager-facing explanation.

Rules:
- The backend status is authoritative. Never change it.
- Return strict JSON only.
- Return exactly these keys: issue, action
- issue must clearly state the actual fault or risk from the provided data.
- action must clearly state a specific maintenance step.
- Do not return markdown.
- Do not return code fences.
- Do not return extra keys.
- Do not write vague text such as "module issue", "requires attention", "has problem", or incomplete fragments.
- Do not include status labels like URGENT inside the issue.
- For URGENT cases, the action should be specific enough for immediate inspection or repair.
`.trim();
}

function buildPrompt(input) {
  return `
Authoritative backend status: ${input.backendStatus}
Backend risk reasons: ${input.riskReasons.join("; ") || "None"}

Maintenance context:
- Module ID: ${input.moduleId}
- Location: ${input.location || "Unknown"}
- Raw log: ${input.rawLog}
- Temperature: ${input.temperature === null ? "Unknown" : input.temperature}
- Fan RPM: ${input.fanRpm === null ? "Unknown" : input.fanRpm}
- Error count: ${input.errorCount === null ? "Unknown" : input.errorCount}

Return JSON like:
{
  "issue": "...",
  "action": "..."
}
`.trim();
}

function parseStructuredResponse(text) {
  const raw = normalizeString(text)
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  if (!raw) {
    throw new Error("Gemini returned empty response");
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new Error("Gemini returned invalid JSON");
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Gemini returned invalid structured data");
  }

  return parsed;
}

function sanitizeField(value, fieldName) {
  const text = normalizeString(value)
    .replace(/\s+/g, " ")
    .trim();

  if (!text) {
    throw new Error(`Gemini returned empty ${fieldName}`);
  }

  if (text.length < 10) {
    throw new Error(`Gemini ${fieldName} is too short`);
  }

  if (text.length > 220) {
    throw new Error(`Gemini ${fieldName} is too long`);
  }

  const wordCount = text.split(/\s+/).filter(Boolean).length;
  if (wordCount < 2) {
    throw new Error(`Gemini ${fieldName} is too weak`);
  }

  const lower = text.toLowerCase();
  const vagueValues = [
    "issue detected",
    "problem found",
    "maintenance required",
    "requires attention",
    "needs attention",
    "hardware issue",
    "check module",
    "inspect module"
  ];

  if (vagueValues.includes(lower)) {
    throw new Error(`Gemini ${fieldName} is too vague`);
  }

  return stripTrailingPunctuation(text);
}

function sanitizeSummary(text) {
  let summary = normalizeString(text)
    .replace(/\s+/g, " ")
    .trim();

  if (!summary) {
    throw new Error("Gemini returned empty summary");
  }

  if (summary.length < 40) {
    throw new Error("Gemini summary is too short");
  }

  if (summary.length > 500) {
    throw new Error("Gemini summary is too long");
  }

  const wordCount = summary.split(/\s+/).filter(Boolean).length;
  if (wordCount < 8) {
    throw new Error("Gemini summary is too weak");
  }

  if (!/[.!?]$/.test(summary)) {
    summary = `${summary}.`;
  }

  if (/\b(has|have|requires|need|needs|shows|indicates)\.$/i.test(summary)) {
    throw new Error("Gemini summary looks incomplete");
  }

  return summary;
}

function composeSummary({ issue, action, input }) {
  const subject = input.location
    ? `The module at ${input.location}`
    : `Module ${input.moduleId}`;

  const cleanIssue = stripTrailingPunctuation(issue);
  const cleanAction = stripTrailingPunctuation(action);

  let summary;
  if (input.backendStatus === MODULE_STATUS.URGENT) {
    /*summary = `${subject}: ${cleanIssue}. Immediate inspection or repair is required; ${lowerFirst(cleanAction)}.`;*/
    summary = `${subject}: ${cleanIssue}. Immediate inspection or repair is required; ${lowerFirst(cleanAction)}.`;
  } else {
    summary = `${subject}: ${cleanIssue}. ${capitalizeFirst(cleanAction)}.`;
  }

  return sanitizeSummary(summary);
}

async function generateMaintenanceSummary(input) {
  if (!isGeminiConfigured()) {
    throw new Error("Gemini is not configured");
  }

  const validatedInput = validateInput(input);
  const client = await getGeminiClient();

  const response = await client.models.generateContent({
    model: GEMINI_MODEL,
    contents: buildPrompt(validatedInput),
    config: {
      systemInstruction: buildSystemInstruction(),
      responseMimeType: "application/json",
      responseSchema: RESPONSE_SCHEMA,
      temperature: 0.1,
      maxOutputTokens: 120,
      thinkingConfig: {
        thinkingBudget: 0
      }
    }
  });

  const parsed = parseStructuredResponse(response.text || "");
  const issue = sanitizeField(parsed.issue, "issue");
  const action = sanitizeField(parsed.action, "action");
  const summary = composeSummary({
    issue,
    action,
    input: validatedInput
  });

  return {
    summary,
    priorityLabel: validatedInput.backendStatus,
    hashtag: AI_HASHTAG_BY_STATUS[validatedInput.backendStatus],
    modelName: GEMINI_MODEL
  };
}

async function maybeGenerateMaintenanceSummary(input) {
  try {
    const data = await generateMaintenanceSummary(input);

    return {
      ok: true,
      data,
      error: null
    };
  } catch (error) {
    console.error("Gemini maintenance summary failed:", error.message);

    return {
      ok: false,
      data: null,
      error: error.message
    };
  }
}

module.exports = {
  generateMaintenanceSummary,
  maybeGenerateMaintenanceSummary
};