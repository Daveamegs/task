const RATE_LIMIT_KEY = "oneus_form_submissions";
const MAX_SUBMISSIONS = 2;
const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MIN_FILL_TIME_MS = 3000; // Minimum 3s to fill a form — bots submit near-instantly
const FORM_LOAD_KEY = "oneus_form_load_time";

interface SubmissionRecord {
  timestamps: number[];
}

export function isRateLimited(): boolean {
  try {
    const raw = localStorage.getItem(RATE_LIMIT_KEY);
    if (!raw) return false;
    const record: SubmissionRecord = JSON.parse(raw);
    const now = Date.now();
    const recent = record.timestamps.filter((t) => now - t < WINDOW_MS);
    return recent.length >= MAX_SUBMISSIONS;
  } catch {
    return false;
  }
}

export function recordSubmission(): void {
  try {
    const raw = localStorage.getItem(RATE_LIMIT_KEY);
    const record: SubmissionRecord = raw ? JSON.parse(raw) : { timestamps: [] };
    const now = Date.now();
    record.timestamps = record.timestamps.filter((t) => now - t < WINDOW_MS);
    record.timestamps.push(now);
    localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(record));
  } catch {
    // localStorage unavailable — skip
  }
}

export function isHoneypotFilled(value: string): boolean {
  return value.trim().length > 0;
}

/** Call when a form mounts to record the load time. */
export function recordFormLoad(): void {
  try {
    sessionStorage.setItem(FORM_LOAD_KEY, String(Date.now()));
  } catch {
    // sessionStorage unavailable — skip
  }
}

/** Returns true if the form was submitted too quickly (likely a bot). */
export function isSubmittedTooFast(): boolean {
  try {
    const loadTime = sessionStorage.getItem(FORM_LOAD_KEY);
    if (!loadTime) return false; // Can't determine — allow
    const elapsed = Date.now() - Number(loadTime);
    return elapsed < MIN_FILL_TIME_MS;
  } catch {
    return false;
  }
}

/** Generate a simple addition challenge. Returns { question, answer }. */
export function generateMathChallenge(): { question: string; answer: number } {
  const a = Math.floor(Math.random() * 9) + 1;
  const b = Math.floor(Math.random() * 9) + 1;
  return { question: `${a} + ${b}`, answer: a + b };
}

/** Validate a user's answer against the expected answer. */
export function validateMathChallenge(userAnswer: string, expected: number): boolean {
  const parsed = parseInt(userAnswer.trim(), 10);
  return !isNaN(parsed) && parsed === expected;
}
