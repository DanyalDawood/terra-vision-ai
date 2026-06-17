// Edge function: generates or edits landscape images via HuggingFace Space,
// uploads result to Supabase storage, and inserts metadata.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface Body {
  type: "generate" | "inpaint";
  prompt: string;
  negativePrompt?: string;
  parameters?: { steps?: number; guidance?: number; seed?: number; aspect?: string };
  sourceImage?: string; // data URL or https URL, only for inpaint
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function decodeDataUrl(dataUrl: string) {
  const match = dataUrl.match(/^data:(image\/\w+);base64,(.+)$/);
  if (!match) throw new Error("Invalid data URL image format");
  const mime = match[1];
  const ext = mime.split("/")[1] ?? "png";
  const b64 = match[2];
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return { mime, ext, bytes };
}

async function parseImageResponse(resp: Response): Promise<{ mime: string; ext: string; bytes: Uint8Array }> {
  const contentType = resp.headers.get("content-type") ?? "";
  if (contentType.startsWith("image/")) {
    const mime = contentType.split(";")[0];
    const ext = mime.split("/")[1] ?? "png";
    const bytes = new Uint8Array(await resp.arrayBuffer());
    return { mime, ext, bytes };
  }

  const payload = await resp.json();
  const candidate =
    payload?.image_base64 ??
    payload?.image ??
    payload?.output ??
    payload?.data?.[0] ??
    payload?.result?.image ??
    payload?.result?.output ??
    payload?.image_url;

  if (!candidate || typeof candidate !== "string") {
    throw new Error(payload?.error ?? payload?.detail ?? "No image found in backend response");
  }

  if (candidate.startsWith("data:image/")) {
    return decodeDataUrl(candidate);
  }
  if (candidate.startsWith("http://") || candidate.startsWith("https://")) {
    const imgResp = await fetch(candidate);
    if (!imgResp.ok) throw new Error(`Failed to fetch returned image URL (${imgResp.status})`);
    const mime = imgResp.headers.get("content-type")?.split(";")[0] ?? "image/png";
    const ext = mime.split("/")[1] ?? "png";
    const bytes = new Uint8Array(await imgResp.arrayBuffer());
    return { mime, ext, bytes };
  }

  const mime = "image/png";
  const ext = "png";
  const bytes = Uint8Array.from(atob(candidate), (c) => c.charCodeAt(0));
  return { mime, ext, bytes };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const SPACE_URL = Deno.env.get("HUGGINGFACE_SPACE_URL");
    const SPACE_TOKEN = Deno.env.get("HUGGINGFACE_API_TOKEN") ?? Deno.env.get("HF_TOKEN");
    if (!SPACE_URL) return json({ error: "HUGGINGFACE_SPACE_URL is not configured" }, 500);

    // Verify user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Unauthorized" }, 401);
    const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) return json({ error: "Unauthorized" }, 401);
    const userId = userData.user.id;

    const body = (await req.json()) as Body;
    if (!body.prompt || body.prompt.trim().length < 3) return json({ error: "Prompt is too short" }, 400);
    if (body.type === "inpaint" && !body.sourceImage) return json({ error: "Source image is required for inpaint" }, 400);

    const endpoint = body.type === "inpaint" ? "inpaint" : "generate";
    const requestUrl = `${SPACE_URL.replace(/\/$/, "")}/${endpoint}`;
    const aiResponse = await fetch(requestUrl, {
      method: "POST",
      headers: {
        ...(SPACE_TOKEN ? { Authorization: `Bearer ${SPACE_TOKEN}` } : {}),
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(120000),
      body: JSON.stringify({
        prompt: body.prompt,
        negative_prompt: body.negativePrompt ?? "",
        source_image: body.sourceImage ?? null,
        parameters: {
          steps: body.parameters?.steps ?? 30,
          guidance: body.parameters?.guidance ?? 7.5,
          seed: body.parameters?.seed ?? Math.floor(Math.random() * 1_000_000),
          aspect: body.parameters?.aspect ?? "landscape",
        },
      }),
    });

    if (!aiResponse.ok) {
      const t = await aiResponse.text();
      console.error("HuggingFace Space error:", { status: aiResponse.status, body: t });
      return json({ error: t || `HuggingFace Space error (${aiResponse.status})` }, aiResponse.status);
    }

    const { mime, ext, bytes } = await parseImageResponse(aiResponse);

    // Upload via service role
    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const filename = `${userId}/${crypto.randomUUID()}.${ext}`;
    const { error: upErr } = await admin.storage
      .from("generated-images")
      .upload(filename, bytes, { contentType: mime, upsert: false });
    if (upErr) {
      console.error("Upload error:", upErr);
      return json({ error: "Storage upload failed" }, 500);
    }

    const { data: pub } = admin.storage.from("generated-images").getPublicUrl(filename);
    const imageUrl = pub.publicUrl;

    // Insert metadata using user client (RLS)
    const { data: row, error: insErr } = await userClient
      .from("generated_images")
      .insert({
        user_id: userId,
        image_url: imageUrl,
        prompt: body.prompt,
        negative_prompt: body.negativePrompt ?? null,
        type: body.type,
        parameters: body.parameters ?? {},
        source_image_url: body.type === "inpaint" ? body.sourceImage ?? null : null,
      })
      .select()
      .single();

    if (insErr) {
      console.error("Insert error:", insErr);
    }

    return json({ image_url: imageUrl, id: row?.id ?? null });
  } catch (e) {
    console.error("generate-image error:", e);
    return json({ error: e instanceof Error ? e.message : "Unknown error" }, 500);
  }
});
