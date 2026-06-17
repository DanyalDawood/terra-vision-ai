// dashboard.tsx

import { createFileRoute, Navigate } from "@tanstack/react-router";
import React, { useState, useRef, useEffect, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Sparkles,
  Wand2,
  Upload,
  Loader2,
  Dice5,
  Eraser,
  Undo2,
  ChevronDown,
  Image as ImageIcon,
} from "lucide-react";
import { toast } from "sonner";
import * as api from "@/lib/api";
import type { AccuracyData } from "@/lib/api";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { AuroraBackground } from "@/components/AuroraBackground";
import { StylePresetPicker, applyStyle } from "@/components/StylePresets";
import { OutputCard, type OutputItem } from "@/components/OutputCard";
import { consumeInpaintSource, urlToDataUrl } from "@/lib/inpaint-transfer";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Terra Vision AI" },
      { name: "description", content: "Generate and inpaint AI landscapes." },
    ],
  }),
  component: DashboardPage,
});

interface AdvancedParams {
  steps: number;
  guidance: number;
  seed: number;
  aspect: "square" | "landscape" | "portrait";
}

const defaultParams: AdvancedParams = {
  steps: 30,
  guidance: 7.5,
  seed: Math.floor(Math.random() * 1_000_000),
  aspect: "landscape",
};

function DashboardPage() {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<"generate" | "inpaint">("inpaint");
  const [pendingInpaintSource, setPendingInpaintSource] = useState<string | null>(null);

  // On mount, check if another page (My Images / Samples) staged an image
  useEffect(() => {
    const staged = consumeInpaintSource();
    if (staged) {
      setPendingInpaintSource(staged);
      setActiveTab("inpaint");
    }
  }, []);

  const sendToInpaint = useCallback((dataUrl: string) => {
    setPendingInpaintSource(dataUrl);
    setActiveTab("inpaint");
  }, []);

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" search={{ redirect: "/dashboard" }} />;

  return (
    <div className="relative min-h-[calc(100vh-4rem)]">
      <AuroraBackground className="opacity-50" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-6"
        >
          <h1 className="font-display text-3xl sm:text-4xl font-bold">
            <span className="text-gradient">Studio</span>
          </h1>
          <p className="text-muted-foreground mt-1">Compose your next vista.</p>
        </motion.div>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "generate" | "inpaint")}>
         <TabsList className="glass-strong border border-border p-1">
  <TabsTrigger
    value="inpaint"
    className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
  >
    <Wand2 className="h-4 w-4 mr-1.5" /> Inpaint
  </TabsTrigger>
</TabsList>

          
          <TabsContent value="inpaint" className="mt-6">
            <InpaintTab
              userId={user.id}
              pendingSource={pendingInpaintSource}
              onSourceConsumed={() => setPendingInpaintSource(null)}
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

/* ======================== Reusable section header ======================== */

function Section({
  title,
  id,
  open,
  toggleSection,
  children,
}: {
  title: string;
  id: string;
  open: boolean;
  toggleSection: (key: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-[#1e3a8a]/35 bg-[#0f1419]/60 backdrop-blur-md">
      <button
        type="button"
        onClick={() => toggleSection(id)}
        className="w-full rounded-2xl px-5 py-3.5 flex items-center justify-between text-left hover:border-primary/40 transition-colors"
      >
        <span className="text-sm font-semibold tracking-wide uppercase text-muted-foreground">{title}</span>
        <ChevronDown
          className={cn("h-4 w-4 text-muted-foreground transition-transform duration-200", open && "rotate-180")}
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="glass rounded-2xl p-5 m-2 mt-0 space-y-5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ======================== GENERATE TAB ======================== */

function GenerateTab({
  userId,
  onSendToInpaint,
}: {
  userId: string;
  onSendToInpaint: (dataUrl: string) => void;
}) {
  const [prompt, setPrompt] = useState("");
  const [negativePrompt, setNegativePrompt] = useState("");
  const [styleId, setStyleId] = useState<string>("none");
  const [params, setParams] = useState<AdvancedParams>(defaultParams);
  const [numImages, setNumImages] = useState<1 | 2 | 3 | 4>(1);
  const [outputs, setOutputs] = useState<OutputItem[]>([]);
  const [generating, setGenerating] = useState(false);
  const [warming, setWarming] = useState(false);
  const [completed, setCompleted] = useState(0);

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    prompt: true,
    style: true,
    output: false,
    advanced: false,
  });

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Pull staged sample prompt from sessionStorage (Samples page integration)
  useEffect(() => {
    const p = sessionStorage.getItem("tv-prefill-prompt");
    if (p) {
      setPrompt(p);
      sessionStorage.removeItem("tv-prefill-prompt");
    }
  }, []);

  const generateOne = async (slot: number, fullPrompt: string, seed: number) => {
    try {
      const { data, error } = await supabase.functions.invoke("generate-image", {
        body: {
          type: "generate",
          prompt: fullPrompt,
          negativePrompt: negativePrompt || undefined,
          parameters: { ...params, seed },
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setOutputs((prev) => {
        const next = [...prev];
        next[slot] = {
          status: "done",
          imageUrl: data.image_url,
          imageId: data.id ?? null,
        };
        return next;
      });
    } catch (e) {
      console.error("Generate slot failed", { slot, error: e });
      let errorMessage = "Failed";
      if (e instanceof Error) errorMessage = e.message;
      if (typeof e === "object" && e && "context" in e) {
        const ctx = (e as { context?: unknown }).context;
        if (typeof ctx === "object" && ctx && "error" in ctx) {
          const maybeErr = (ctx as { error?: unknown }).error;
          if (typeof maybeErr === "string") errorMessage = maybeErr;
        }
      }
      setOutputs((prev) => {
        const next = [...prev];
        next[slot] = {
          status: "error",
          imageUrl: null,
          error: errorMessage,
        };
        return next;
      });
    } finally {
      setCompleted((c) => c + 1);
    }
  };

  const handleGenerate = async () => {
    if (prompt.trim().length < 3) {
      toast.error("Please enter a more descriptive prompt.");
      return;
    }
    setGenerating(true);
    setCompleted(0);
    setOutputs(
      Array.from({ length: numImages }, () => ({
        status: "pending" as const,
        imageUrl: null,
      })),
    );
    const warmTimer = setTimeout(() => setWarming(true), 10000);

    const fullPrompt = applyStyle(prompt, styleId);
    const baseSeed = params.seed;

    try {
      await Promise.all(
        Array.from({ length: numImages }, (_, i) =>
          generateOne(i, fullPrompt, baseSeed + i * 1009),
        ),
      );
      toast.success(numImages === 1 ? "Landscape conjured!" : "All images ready!");
    } finally {
      clearTimeout(warmTimer);
      setWarming(false);
      setGenerating(false);
    }
  };

  // ⌘/Ctrl+Enter shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !generating) handleGenerate();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prompt, negativePrompt, params, generating, numImages, styleId]);

  const gridCols =
    outputs.length === 1
      ? "grid-cols-1"
      : outputs.length === 2
        ? "grid-cols-2"
        : outputs.length === 3
          ? "grid-cols-3"
          : "grid-cols-2";

  return (
    <div className="grid lg:grid-cols-5 gap-6">
      <div className="lg:col-span-3 space-y-3.5">
        {/* Prompt */}
        <Section
          title="Prompt"
          id="prompt"
          open={openSections.prompt}
          toggleSection={toggleSection}
        >
          <div>
            <Label htmlFor="prompt" className="text-sm font-medium">
              Describe your landscape
            </Label>
            <Textarea
              id="prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. lush garden with manicured lawn, flower borders and stone pathway..."
              className="mt-2 min-h-28 resize-none bg-input/40 border-border focus-visible:ring-primary"
            />
            <p className="text-xs text-muted-foreground mt-2">
              Press <kbd className="rounded bg-muted px-1.5 py-0.5 text-[10px]">⌘/Ctrl + Enter</kbd>{" "}
              to generate.
            </p>
          </div>
          <div>
            <Label htmlFor="negative" className="text-sm">
              Negative prompt (optional)
            </Label>
            <Textarea
              id="negative"
              value={negativePrompt}
              onChange={(e) => setNegativePrompt(e.target.value)}
              placeholder="blurry, low quality, watermark, people, text"
              className="mt-1.5 min-h-16 resize-none bg-input/40"
            />
          </div>
        </Section>

        {/* Style */}
        <Section title="Style" id="style" open={openSections.style} toggleSection={toggleSection}>
          <StylePresetPicker value={styleId} onChange={setStyleId} />
        </Section>

        {/* Output */}
        <Section
          title="Output"
          id="output"
          open={openSections.output}
          toggleSection={toggleSection}
        >
          <div className="space-y-4">
            <div>
              <label className="mb-2 block text-xs font-medium uppercase tracking-wide text-white/60">
                Number of images
              </label>
              <div className="flex gap-2">
              {[1, 2, 3, 4].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setNumImages(n as 1 | 2 | 3 | 4)}
                    aria-pressed={numImages === n}
                  className={cn(
                    "h-11 w-11 rounded-lg border font-medium transition-all",
                    numImages === n
                        ? "border-blue-500 bg-blue-500/20 text-blue-400 shadow-[0_0_12px_rgba(59,130,246,0.5)]"
                        : "border-white/10 bg-white/5 text-white/60 hover:border-white/30 hover:text-white",
                  )}
                >
                  {n}
                </button>
              ))}
              </div>
              <p className="mt-2 text-xs text-white/40">Generate up to 4 variations at once</p>
            </div>
            <div>
              <label className="mb-2 block text-xs font-medium uppercase tracking-wide text-white/60">
                Aspect ratio
              </label>
              <Select
                value={params.aspect}
                onValueChange={(v) =>
                  setParams((p) => ({ ...p, aspect: v as AdvancedParams["aspect"] }))
                }
              >
                <SelectTrigger className="bg-input/40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="square">Square (1:1)</SelectItem>
                  <SelectItem value="landscape">Landscape (16:9)</SelectItem>
                  <SelectItem value="portrait">Portrait (3:4)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </Section>

        {/* Advanced */}
        <Section
          title="Advanced"
          id="advanced"
          open={openSections.advanced}
          toggleSection={toggleSection}
        >
          <SliderRow
            label="Inference steps"
            value={params.steps}
            min={20}
            max={50}
            step={1}
            onChange={(v) => setParams((p) => ({ ...p, steps: v }))}
          />
          <SliderRow
            label="Guidance scale"
            value={params.guidance}
            min={1}
            max={20}
            step={0.5}
            onChange={(v) => setParams((p) => ({ ...p, guidance: v }))}
          />
          <div>
            <Label className="flex items-center justify-between">
              <span>Seed</span>
              <button
                type="button"
                className="text-xs text-primary hover:underline inline-flex items-center gap-1"
                onClick={() =>
                  setParams((p) => ({ ...p, seed: Math.floor(Math.random() * 1_000_000) }))
                }
              >
                <Dice5 className="h-3 w-3" /> Randomize
              </button>
            </Label>
            <Input
              type="number"
              value={params.seed}
              onChange={(e) => setParams((p) => ({ ...p, seed: Number(e.target.value) || 0 }))}
              className="mt-1.5 bg-input/40"
            />
          </div>
        </Section>

        <Button
          variant="hero"
          size="xl"
          className="w-full"
          onClick={handleGenerate}
          disabled={generating}
        >
          {generating ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              {warming
                ? "Warming up GPU..."
                : numImages > 1
                  ? `Generating ${numImages} images... (${completed}/${numImages})`
                  : "Generating..."}
            </>
          ) : (
            <>
              <Sparkles className="h-5 w-5" />
              Generate {numImages > 1 ? `${numImages} images` : ""}
            </>
          )}
        </Button>
      </div>

      <div className="lg:col-span-2">
        <div className="glass-strong rounded-2xl p-5 sticky top-20">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-semibold">Output</h3>
            {generating && numImages > 1 && (
              <span className="text-xs text-muted-foreground tabular-nums">
                {completed}/{numImages} complete
              </span>
            )}
          </div>

          {outputs.length === 0 ? (
            <div className="aspect-square rounded-xl border border-border bg-black/30 flex flex-col items-center justify-center gap-3 text-muted-foreground">
              <ImageIcon className="h-10 w-10 opacity-40" />
              <p className="text-sm">Your landscape appears here</p>
            </div>
          ) : (
            <motion.div layout className={`grid ${gridCols} gap-3`}>
              {outputs.map((item, i) => (
                <OutputCard
                  key={i}
                  item={item}
                  prompt={prompt}
                  userId={userId}
                  onUseAsInput={onSendToInpaint}
                  onRetry={() => {
                    if (!prompt.trim()) return;
                    const fullPrompt = applyStyle(prompt, styleId);
                    setOutputs((prev) => {
                      const next = [...prev];
                      next[i] = { status: "pending", imageUrl: null };
                      return next;
                    });
                    void generateOne(i, fullPrompt, params.seed + i * 1009);
                  }}
                />
              ))}
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ======================== INPAINT TAB ======================== */

function InpaintTab({
  userId,
  pendingSource,
  onSourceConsumed,
}: {
  userId: string;
  pendingSource: string | null;
  onSourceConsumed: () => void;
}) {
  const [prompt, setPrompt] = useState("");
  const [negativePrompt, setNegativePrompt] = useState("");
  const [styleId, setStyleId] = useState<string>("none");
  const [params, setParams] = useState<AdvancedParams>(defaultParams);
  const [inpaintNumImages, setInpaintNumImages] = useState<1 | 2 | 3 | 4>(1);
  const [generating, setGenerating] = useState(false);
  const [outputs, setOutputs] = useState<OutputItem[]>([]);
  const [completed, setCompleted] = useState(0);
  const [sourceImage, setSourceImage] = useState<string | null>(null);
  // ── Rectangle selection state (replaces brush) ──────────────────
  // User clicks and drags to draw a rectangle like a screenshot tool.
  // The filled rectangle becomes the inpaint mask.
  const maskCanvasRef    = useRef<HTMLCanvasElement>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef      = useRef<HTMLImageElement | null>(null);
  const [warming,   setWarming]  = useState(false);
  const fullDimsRef = useRef<{ w: number; h: number }>({ w: 512, h: 512 });
  // Rectangle drawing state
  const isDrawingRect = useRef(false);
  const rectStart     = useRef<{ x: number; y: number } | null>(null);
  const rectCurrent   = useRef<{ x: number; y: number } | null>(null);
  // history stores committed rectangles as ImageData snapshots
  const [history, setHistory] = useState<ImageData[]>([]);

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    prompt: true,
    style: true,
    output: false,
    advanced: false,
  });

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Receive image from other parts of the app
  useEffect(() => {
    if (pendingSource) {
      setSourceImage(pendingSource);
      setPrompt("");
      setNegativePrompt("");
      setOutputs([]);
      setHistory([]);
      onSourceConsumed();
    }
  }, [pendingSource, onSourceConsumed]);

  const onFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setSourceImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  // ── Canvas init ───────────────────────────────────────────────────
  useEffect(() => {
    if (!sourceImage) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      imgRef.current = img;
      fullDimsRef.current = { w: img.width, h: img.height };
      const maxW  = 800;
      const scale = Math.min(1, maxW / img.width);
      const cw    = Math.round(img.width  * scale);
      const ch    = Math.round(img.height * scale);
      const mc = maskCanvasRef.current!;
      mc.width = cw; mc.height = ch;
      mc.getContext("2d")!.clearRect(0, 0, cw, ch);
      const dc = displayCanvasRef.current!;
      dc.width = cw; dc.height = ch;
      dc.getContext("2d")!.clearRect(0, 0, cw, ch);
      setHistory([]);
    };
    img.src = sourceImage;
  }, [sourceImage]);

  // ── Render display canvas (red overlay + live rect preview) ───────
  const renderDisplay = (liveRect?: { x: number; y: number; w: number; h: number } | null) => {
    const mc = maskCanvasRef.current;
    const dc = displayCanvasRef.current;
    if (!mc || !dc) return;
    const mCtx = mc.getContext("2d")!;
    const dCtx = dc.getContext("2d")!;
    // Convert committed white mask → red overlay
    const mData = mCtx.getImageData(0, 0, mc.width, mc.height);
    const dData = dCtx.createImageData(mc.width, mc.height);
    for (let i = 0; i < mData.data.length; i += 4) {
      const painted = mData.data[i] > 128;
      dData.data[i]   = painted ? 239 : 0;
      dData.data[i+1] = painted ? 68  : 0;
      dData.data[i+2] = painted ? 68  : 0;
      dData.data[i+3] = painted ? 150 : 0;
    }
    dCtx.putImageData(dData, 0, 0);
    // Draw live rectangle preview while dragging
    if (liveRect) {
      dCtx.strokeStyle = "rgba(239,68,68,0.9)";
      dCtx.lineWidth   = 2;
      dCtx.setLineDash([6, 3]);
      dCtx.strokeRect(liveRect.x, liveRect.y, liveRect.w, liveRect.h);
      dCtx.setLineDash([]);
      dCtx.fillStyle = "rgba(239,68,68,0.25)";
      dCtx.fillRect(liveRect.x, liveRect.y, liveRect.w, liveRect.h);
    }
  };

  // ── Pointer helpers ───────────────────────────────────────────────
  const getPos = (e: React.PointerEvent) => {
    const dc   = displayCanvasRef.current!;
    const rect = dc.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width)  * dc.width,
      y: ((e.clientY - rect.top)  / rect.height) * dc.height,
    };
  };

  // ── Rectangle drawing handlers ────────────────────────────────────
  const startDraw = (e: React.PointerEvent) => {
    const pos = getPos(e);
    rectStart.current   = pos;
    rectCurrent.current = pos;
    isDrawingRect.current = true;
    // Save undo snapshot before committing
    const mc  = maskCanvasRef.current!;
    const ctx = mc.getContext("2d")!;
    setHistory(h => [...h.slice(-19), ctx.getImageData(0, 0, mc.width, mc.height)]);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const drawTo = (e: React.PointerEvent) => {
    if (!isDrawingRect.current || !rectStart.current) return;
    const pos = getPos(e);
    rectCurrent.current = pos;
    const rx = Math.min(rectStart.current.x, pos.x);
    const ry = Math.min(rectStart.current.y, pos.y);
    const rw = Math.abs(pos.x - rectStart.current.x);
    const rh = Math.abs(pos.y - rectStart.current.y);
    renderDisplay({ x: rx, y: ry, w: rw, h: rh });
  };

  const endDraw = (e: React.PointerEvent) => {
    if (!isDrawingRect.current || !rectStart.current || !rectCurrent.current) return;
    isDrawingRect.current = false;
    const start = rectStart.current;
    const end   = rectCurrent.current;
    const rx = Math.min(start.x, end.x);
    const ry = Math.min(start.y, end.y);
    const rw = Math.abs(end.x - start.x);
    const rh = Math.abs(end.y - start.y);
    // Only commit if rectangle is big enough
    if (rw > 5 && rh > 5) {
      const mCtx = maskCanvasRef.current!.getContext("2d")!;
      mCtx.fillStyle = "rgba(255,255,255,1)";
      mCtx.fillRect(rx, ry, rw, rh);
    }
    rectStart.current   = null;
    rectCurrent.current = null;
    renderDisplay();
  };

  const undo = () => {
    const mc  = maskCanvasRef.current!;
    const ctx = mc.getContext("2d")!;
    setHistory(h => {
      if (!h.length) return h;
      ctx.putImageData(h[h.length - 1], 0, 0);
      renderDisplay();
      return h.slice(0, -1);
    });
  };

  const clearMask = () => {
    const mc = maskCanvasRef.current!;
    mc.getContext("2d")!.clearRect(0, 0, mc.width, mc.height);
    displayCanvasRef.current!.getContext("2d")!.clearRect(0, 0, mc.width, mc.height);
    setHistory([]);
  };

  // Export clean binary mask PNG at full source image resolution
  const buildMaskDataUrl = (): string | null => {
    const mc = maskCanvasRef.current;
    if (!mc) return null;
    const { w: fullW, h: fullH } = fullDimsRef.current;
    const ctx  = mc.getContext("2d")!;
    const data = ctx.getImageData(0, 0, mc.width, mc.height);

    // Read pixels directly — white painted pixels have R=255
    // Build a clean black/white ImageData:
    //   painted pixel (R>128) → output white (255,255,255,255)
    //   unpainted pixel       → output black (0,0,0,255)
    let painted = 0;
    const cleanData = new ImageData(mc.width, mc.height);
    for (let i = 0; i < data.data.length; i += 4) {
      const isPainted = data.data[i] > 128;  // R channel
      if (isPainted) {
        painted++;
        cleanData.data[i]   = 255;  // R
        cleanData.data[i+1] = 255;  // G
        cleanData.data[i+2] = 255;  // B
        cleanData.data[i+3] = 255;  // A fully opaque
      } else {
        cleanData.data[i]   = 0;
        cleanData.data[i+1] = 0;
        cleanData.data[i+2] = 0;
        cleanData.data[i+3] = 255;  // A fully opaque black
      }
    }

    if (!painted) return null;

    // Write clean pixels to a temp canvas at display size
    const tmp    = document.createElement("canvas");
    tmp.width    = mc.width;
    tmp.height   = mc.height;
    tmp.getContext("2d")!.putImageData(cleanData, 0, 0);

    // Scale up to full source image resolution
    const out    = document.createElement("canvas");
    out.width    = fullW;
    out.height   = fullH;
    const outCtx = out.getContext("2d")!;
    outCtx.imageSmoothingEnabled = false;
    outCtx.drawImage(tmp, 0, 0, fullW, fullH);

    const pct = ((painted / (mc.width * mc.height)) * 100).toFixed(1);
    console.log(`[mask] exported: ${painted}px painted (${pct}% of canvas)`);
    return out.toDataURL("image/png");
  };

  const inpaintOne = async (slot: number, fullPrompt: string, seed: number) => {
    if (!sourceImage) return;
    const maskDataUrl = buildMaskDataUrl();
    if (!maskDataUrl) {
      setOutputs((prev) => {
        const next = [...prev];
        next[slot] = { status: "error", imageUrl: null, error: "Paint a mask area first." };
        return next;
      });
      setCompleted((c) => c + 1);
      return;
    }
    try {
      const data = await api.inpaint({
        prompt:          fullPrompt,
        negative_prompt: negativePrompt || undefined,
        steps:           params.steps,
        guidance:        params.guidance,
        seed,
        source_image:    sourceImage,
        mask_image:      maskDataUrl,
      });
      setOutputs((prev) => {
        const next = [...prev];
        next[slot] = {
          status:   "done",
          imageUrl: data.image_url,
          imageId:  data.id ?? null,
          accuracy: data.accuracy,
        };
        return next;
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Inpaint failed";
      setOutputs((prev) => {
        const next = [...prev];
        next[slot] = { status: "error", imageUrl: null, error: msg };
        return next;
      });
    } finally {
      setCompleted((c) => c + 1);
    }
  };

  const handleInpaint = async () => {
    if (!sourceImage) {
      toast.error("Upload an image first.");
      return;
    }
    if (prompt.trim().length < 3) {
      toast.error("Describe what should fill the masked area.");
      return;
    }
    setGenerating(true);
    setWarming(false);
    setCompleted(0);
    setOutputs(
      Array.from({ length: inpaintNumImages }, () => ({
        status: "pending" as const,
        imageUrl: null,
      })),
    );
    const warmTimer = setTimeout(() => setWarming(true), 10000);
    try {
      const fullPrompt = applyStyle(prompt, styleId);
      const baseSeed = params.seed;
      // Sequential — parallel calls crash the single-GPU Kaggle server
      for (let i = 0; i < inpaintNumImages; i++) {
        await inpaintOne(i, fullPrompt, baseSeed + i * 1009);
      }
      toast.success(inpaintNumImages === 1 ? "Inpaint complete!" : "Inpaint variations ready!");
    } finally {
      clearTimeout(warmTimer);
      setWarming(false);
      setGenerating(false);
    }
  };

  // "Use as Input Again" — load the inpaint result back into the canvas
  const useResultAsInput = async (urlOrData: string) => {
    try {
      const dataUrl = await urlToDataUrl(urlOrData);
      setSourceImage(dataUrl);
      setOutputs([]);
      setPrompt("");
      setNegativePrompt("");
      clearMask();
      toast.success("Image loaded into Inpaint canvas");
    } catch {
      toast.error("Couldn't load image");
    }
  };

  const gridCols =
    outputs.length === 1
      ? "grid-cols-1"
      : outputs.length === 2
        ? "grid-cols-2"
        : outputs.length === 3
          ? "grid-cols-3"
          : "grid-cols-2";

  return (
    <div className="grid lg:grid-cols-5 gap-6">
      <div className="lg:col-span-3 space-y-3.5">
        {/* Source / canvas */}
        <div className="glass-strong rounded-2xl p-5">
          <Label className="text-sm font-semibold tracking-wide uppercase text-muted-foreground">
            Source image &amp; selection
          </Label>
          <p className="text-[11px] text-white/35 mt-0.5">Draw a rectangle over the area to inpaint — everything outside stays untouched</p>
          {!sourceImage ? (
            <label className="mt-3 flex flex-col items-center justify-center gap-2 border-2 border-dashed border-border rounded-xl p-12 cursor-pointer hover:border-primary/60 transition-colors">
              <Upload className="h-8 w-8 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                Drop an image here or click to upload
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
              />
            </label>
          ) : (
            <div className="mt-3 space-y-3">
              <div className="relative rounded-xl overflow-hidden border border-border bg-black select-none">
                <img src={sourceImage} alt="Source" className="block w-full pointer-events-none" draggable={false} />
                {/* Hidden mask canvas — solid white paint, exported as mask PNG */}
                <canvas ref={maskCanvasRef} className="hidden" />
                {/* Visible display canvas — red overlay only, receives pointer events */}
                <canvas
                  ref={displayCanvasRef}
                  className="absolute inset-0 w-full h-full cursor-crosshair touch-none select-none"
                  onPointerDown={startDraw}
                  onPointerMove={drawTo}
                  onPointerUp={endDraw}
                  onPointerLeave={endDraw}
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[11px] text-white/40 flex-1">
                  Click and drag to draw a selection rectangle over the area to change
                </p>
                <Button variant="outline" size="sm" onClick={undo}>
                  <Undo2 className="h-3.5 w-3.5" /> Undo
                </Button>
                <Button variant="outline" size="sm" onClick={clearMask}>
                  <Eraser className="h-3.5 w-3.5" /> Clear
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setSourceImage(null)}>
                  Change
                </Button>
              </div>
            </div>
          )}
        </div>

        <Section
          title="Prompt"
          id="prompt"
          open={openSections.prompt}
          toggleSection={toggleSection}
        >
          <div>
            <Label htmlFor="ip-prompt" className="text-sm font-medium">
              Replace masked area with
            </Label>
            <Textarea
              id="ip-prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. lush green lawn with colorful flower borders..."
              className="mt-2 min-h-24 resize-none bg-input/40 focus-visible:ring-primary"
            />
            {/* Quick-fill prompt suggestions */}
            <div className="mt-2 space-y-1.5">
              <p className="text-[10px] text-white/35 uppercase tracking-wide">Quick prompts — click to use</p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "lush green lawn with colourful flower borders",
                  "natural stone patio with garden beds",
                  "wildflower meadow with tall grass",
                  "manicured lawn with trimmed hedges",
                  "Japanese zen garden with raked gravel",
                  "drought tolerant garden with succulents",
                  "brick pathway through blooming rose garden",
                  "swimming pool surrounded by tropical plants and palm trees",
                ].map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => setPrompt(suggestion)}
                    className="text-[10px] px-2 py-1 rounded-md border border-white/10 bg-white/5 text-white/50 hover:bg-white/10 hover:text-white/80 hover:border-white/25 transition-all text-left"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div>
            <Label htmlFor="ip-neg" className="text-sm">
              Negative prompt (optional)
            </Label>
            <Textarea
              id="ip-neg"
              value={negativePrompt}
              onChange={(e) => setNegativePrompt(e.target.value)}
              placeholder="blurry, low quality, watermark"
              className="mt-1.5 min-h-16 resize-none bg-input/40"
            />
          </div>
        </Section>

        <Section title="Style" id="style" open={openSections.style} toggleSection={toggleSection}>
          <StylePresetPicker value={styleId} onChange={setStyleId} />
        </Section>

        <Section
          title="Output"
          id="output"
          open={openSections.output}
          toggleSection={toggleSection}
        >
          <div>
            <label className="mb-2 block text-xs font-medium uppercase tracking-wide text-white/60">
              Number of variations
            </label>
            <div className="flex gap-2">
              {[1, 2, 3, 4].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setInpaintNumImages(n as 1 | 2 | 3 | 4)}
                  aria-pressed={inpaintNumImages === n}
                  className={cn(
                    "h-11 w-11 rounded-lg border font-medium transition-all",
                    inpaintNumImages === n
                      ? "border-blue-500 bg-blue-500/20 text-blue-400 shadow-[0_0_12px_rgba(59,130,246,0.5)]"
                      : "border-white/10 bg-white/5 text-white/60 hover:border-white/30 hover:text-white",
                  )}
                >
                  {n}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-white/40">
              Generate up to 4 inpaint variations from the same mask and prompt
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Each variation uses the same mask and prompt with different random seeds.
            </p>
          </div>
        </Section>

        <Section
          title="Advanced"
          id="advanced"
          open={openSections.advanced}
          toggleSection={toggleSection}
        >
          <div>
            <Label className="text-sm">Aspect ratio</Label>
            <Select
              value={params.aspect}
              onValueChange={(v) =>
                setParams((p) => ({ ...p, aspect: v as AdvancedParams["aspect"] }))
              }
            >
              <SelectTrigger className="mt-1.5 bg-input/40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="square">Square (1:1)</SelectItem>
                <SelectItem value="landscape">Landscape (16:9)</SelectItem>
                <SelectItem value="portrait">Portrait (3:4)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <SliderRow
            label="Inference steps"
            value={params.steps}
            min={20}
            max={50}
            step={1}
            onChange={(v) => setParams((p) => ({ ...p, steps: v }))}
          />
          <SliderRow
            label="Guidance scale"
            value={params.guidance}
            min={1}
            max={20}
            step={0.5}
            onChange={(v) => setParams((p) => ({ ...p, guidance: v }))}
          />
          <div>
            <Label className="flex items-center justify-between">
              <span>Seed</span>
              <button
                type="button"
                className="text-xs text-primary hover:underline inline-flex items-center gap-1"
                onClick={() =>
                  setParams((p) => ({ ...p, seed: Math.floor(Math.random() * 1_000_000) }))
                }
              >
                <Dice5 className="h-3 w-3" /> Randomize
              </button>
            </Label>
            <Input
              type="number"
              value={params.seed}
              onChange={(e) => setParams((p) => ({ ...p, seed: Number(e.target.value) || 0 }))}
              className="mt-1.5 bg-input/40"
            />
          </div>
        </Section>

        <Button
          variant="hero"
          size="xl"
          className="w-full"
          onClick={handleInpaint}
          disabled={generating}
        >
          {generating ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              {warming
                ? "Warming up GPU..."
                : inpaintNumImages > 1
                  ? `Reimagining ${inpaintNumImages} variations... (${completed}/${inpaintNumImages})`
                  : "Reimagining..."}
            </>
          ) : (
            <>
              <Wand2 className="h-5 w-5" />
              Inpaint
            </>
          )}
        </Button>
      </div>

      <div className="lg:col-span-2">
        <div className="glass-strong rounded-2xl p-5 sticky top-20">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-semibold">Output</h3>
            {generating && inpaintNumImages > 1 && (
              <span className="text-xs text-muted-foreground tabular-nums">
                {completed}/{inpaintNumImages} complete
              </span>
            )}
          </div>
          {outputs.length === 0 ? (
            <div className="aspect-square rounded-xl border border-border bg-black/30 flex flex-col items-center justify-center gap-3 text-muted-foreground">
              <ImageIcon className="h-10 w-10 opacity-40" />
              <p className="text-sm">Your inpaint result appears here</p>
            </div>
          ) : (
            <motion.div layout className={`grid ${gridCols} gap-3`}>
              {outputs.map((item, i) => (
                <OutputCard
                  key={i}
                  item={item}
                  prompt={prompt}
                  userId={userId}
                  useAsInputLabel="Use as Input Again"
                  onUseAsInput={useResultAsInput}
                  onRetry={() => {
                    if (!prompt.trim()) return;
                    const fullPrompt = applyStyle(prompt, styleId);
                    setOutputs((prev) => {
                      const next = [...prev];
                      next[i] = { status: "pending", imageUrl: null };
                      return next;
                    });
                    void inpaintOne(i, fullPrompt, params.seed + i * 1009);
                  }}
                />
              ))}
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ======================== Helpers ======================== */

// ── Mask coverage warning ────────────────────────────────────────
function MaskCoverageWarning({
  maskCanvasRef,
  history,
}: {
  maskCanvasRef: React.RefObject<HTMLCanvasElement>;
  history: ImageData[];
}) {
  const [coverage, setCoverage] = React.useState(0);

  React.useEffect(() => {
    const mc = maskCanvasRef.current;
    if (!mc) return;
    const ctx = mc.getContext("2d")!;
    const data = ctx.getImageData(0, 0, mc.width, mc.height);
    let painted = 0;
    for (let i = 0; i < data.data.length; i += 4) {
      if (data.data[i] > 128) painted++;
    }
    const pct = Math.round((painted / (mc.width * mc.height)) * 100);
    setCoverage(pct);
  }, [history, maskCanvasRef]);

  if (coverage === 0) return null;

  const isDanger  = coverage > 90;
  const isWarning = coverage > 70;

  return (
    <div className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-[11px] ${
      isDanger  ? "border-red-500/50 bg-red-500/10 text-red-400" :
      isWarning ? "border-yellow-500/50 bg-yellow-500/10 text-yellow-400" :
                  "border-green-500/50 bg-green-500/10 text-green-400"
    }`}>
      <span className="font-mono font-bold">{coverage}%</span>
      <span>
        {isDanger
          ? "⚠ Almost entire image selected — draw a smaller rectangle over just the area to change"
          : isWarning
          ? "Large area selected — confirm this is the region you want to change"
          : "Selection looks good — only this area will be changed"}
      </span>
    </div>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <Label className="text-sm">{label}</Label>
        <span className="text-xs text-muted-foreground tabular-nums">{value}</span>
      </div>
      <Slider
        value={[value]}
        onValueChange={(v) => onChange(v[0])}
        min={min}
        max={max}
        step={step}
        className="mt-2"
      />
    </div>
  );
}