// ============================================================
// FILE: frontend/src/lib/api.ts
// ============================================================

export const API_URL =
  (typeof import.meta !== "undefined" && (import.meta as any).env?.VITE_API_URL) ||
  "http://localhost:8000";

const TOKEN_KEY = "tv-token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

// ----------------------------------------------------------------
// low-level fetch wrapper
// ----------------------------------------------------------------
async function request<T>(
  path: string,
  opts: RequestInit & { auth?: boolean } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(opts.headers as Record<string, string> | undefined),
  };
  if (opts.auth !== false) {
    const token = getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...opts, headers });
  } catch {
    throw new Error(
      `Cannot reach backend at ${API_URL}. Is the FastAPI server running?`,
    );
  }

  let data: unknown = null;
  const text = await res.text();
  if (text) {
    try { data = JSON.parse(text); } catch { data = text; }
  }

  if (!res.ok) {
    const detail =
      (data && typeof data === "object" && data !== null &&
        ("detail" in data ? (data as Record<string, unknown>).detail :
         "message" in data ? (data as Record<string, unknown>).message : null)) ||
      (typeof data === "string" ? data : null) ||
      `Request failed (${res.status})`;
    throw new Error(String(detail));
  }
  return data as T;
}

// ----------------------------------------------------------------
// auth
// ----------------------------------------------------------------
export interface User {
  id:    string;
  name:  string;
  email: string;
}
export interface AuthResponse {
  token: string;
  user:  User;
}

export async function signup(input: { name: string; email: string; password: string }) {
  const data = await request<AuthResponse>("/auth/signup", {
    method: "POST", body: JSON.stringify(input), auth: false,
  });
  setToken(data.token);
  return data;
}
export async function login(input: { email: string; password: string }) {
  const data = await request<AuthResponse>("/auth/login", {
    method: "POST", body: JSON.stringify(input), auth: false,
  });
  setToken(data.token);
  return data;
}
export async function fetchMe(): Promise<User> {
  return request<User>("/auth/me");
}
export function logout() { setToken(null); }

// ----------------------------------------------------------------
// accuracy types  (mirrors backend accuracy.py)
// weights: Prompt Match 55% | Structure 5% | Quality 40%
// ----------------------------------------------------------------
export interface AccuracyMetric {
  score:       number;
  label:       string;
  description: string;
  weight:      string;
}
export interface AccuracyData {
  overall_accuracy: number;
  grade:            string;
  grade_color:      string;
  metrics: {
    prompt_match:           AccuracyMetric;
    structure_preservation: AccuracyMetric;
    image_quality:          AccuracyMetric;
  };
  details: {
    sharpness:         number;
    color_naturalness: number;
    contrast:          number;
    detected_elements: string[];
    green_coverage:    string;
    water_coverage:    string;
  };
  formula: string;
}

// ----------------------------------------------------------------
// generate / inpaint
// ----------------------------------------------------------------
export interface GenerateParams {
  prompt:           string;
  negative_prompt?: string;
  steps?:           number;
  guidance?:        number;
  seed?:            number;
  aspect?:          "square" | "landscape" | "portrait";
}
export interface InpaintParams extends GenerateParams {
  source_image: string;
  mask_image:   string;
}
export interface GenerateResult {
  id:        string;
  image_url: string;
  prompt:    string;
  accuracy:  AccuracyData;
}

export async function generate(params: GenerateParams): Promise<GenerateResult> {
  return request<GenerateResult>("/api/generate", {
    method: "POST", body: JSON.stringify(params),
  });
}
export async function inpaint(params: InpaintParams): Promise<GenerateResult> {
  return request<GenerateResult>("/api/inpaint", {
    method: "POST", body: JSON.stringify(params),
  });
}

// ----------------------------------------------------------------
// gallery
// ----------------------------------------------------------------
export interface MyImage {
  id:         string;
  image_url:  string;
  prompt:     string;
  type:       string;
  feedback:   "like" | "dislike" | null;
  created_at: string | null;
}
export async function fetchMyImages(): Promise<MyImage[]> {
  return request<MyImage[]>("/api/my-images");
}
export async function deleteMyImage(id: string): Promise<{ ok: true }> {
  return request<{ ok: true }>(`/api/my-images/${id}`, { method: "DELETE" });
}
export async function setFeedback(input: {
  image_id?:  string | null;
  image_url:  string;
  feedback:   "like" | "dislike" | null;
}): Promise<{ ok: true; feedback: "like" | "dislike" | null }> {
  return request("/api/feedback", { method: "POST", body: JSON.stringify(input) });
}
export async function fetchFeedbackMap(): Promise<Record<string, "like" | "dislike">> {
  return request<Record<string, "like" | "dislike">>("/api/feedback-map");
}