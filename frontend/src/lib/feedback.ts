// ============================================================
// FILE: frontend/src/lib/feedback.ts  (REPLACED — uses FastAPI)
// ============================================================
import {
  setFeedback as apiSetFeedback,
  fetchFeedbackMap as apiFetchFeedbackMap,
} from "@/lib/api";

export type FeedbackKind = "like" | "dislike";

export async function fetchFeedbackMap(_imageUrls: string[]) {
  // Backend returns a map for the current user; the imageUrls arg
  // is ignored (kept for backward compatibility with existing callers).
  try {
    return await apiFetchFeedbackMap();
  } catch {
    return {} as Record<string, FeedbackKind>;
  }
}

export async function setFeedback(
  _userId: string,
  imageUrl: string,
  kind: FeedbackKind | null,
  meta: { imageId?: string | null; prompt?: string | null } = {},
) {
  // Returns { error } on failure to match the previous Supabase shape callers expect.
  try {
    await apiSetFeedback({
      image_id: meta.imageId ?? null,
      image_url: imageUrl,
      feedback: kind,
    });
    return { error: null as unknown as null };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed";
    return { error: { message: msg } };
  }
}