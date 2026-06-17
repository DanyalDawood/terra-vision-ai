// ============================================================
// FILE: frontend/src/components/OutputCard.tsx
// ============================================================

import { useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { Download, ThumbsUp, ThumbsDown, Wand2, Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setFeedback, type FeedbackKind } from "@/lib/feedback";
import { stageInpaintSource, urlToDataUrl } from "@/lib/inpaint-transfer";
import { AccuracyBadge } from "@/components/AccuracyBadge";
import type { AccuracyData } from "@/lib/api";

export interface OutputItem {
  imageUrl:  string | null;
  imageId?:  string | null;
  status:    "pending" | "done" | "error";
  error?:    string;
  accuracy?: AccuracyData;
}

interface Props {
  item:             OutputItem;
  prompt:           string;
  userId:           string | undefined;
  initialFeedback?: FeedbackKind | null;
  showUseAsInput?:  boolean;
  useAsInputLabel?: string;
  onUseAsInput?:    (dataUrl: string) => void;
  onRetry?:         () => void;
}

export function OutputCard({
  item,
  prompt,
  userId,
  initialFeedback = null,
  showUseAsInput = true,
  useAsInputLabel = "Use as Inpaint Input",
  onUseAsInput,
  onRetry,
}: Props) {
  const [feedback,   setLocal]      = useState<FeedbackKind | null>(initialFeedback);
  const [touched,    setTouched]    = useState(false);
  const [staging,    setStaging]    = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const handleDownload = async () => {
    if (!item.imageUrl) return;
    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width  = img.naturalWidth;
        canvas.height = img.naturalHeight;
        canvas.getContext("2d")!.drawImage(img, 0, 0);
        const dataUrl = canvas.toDataURL("image/png");
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = `terra-vision-${Date.now()}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      };
      img.onerror = () => {
        window.open(item.imageUrl!, "_blank");
      };
      img.src = item.imageUrl + "?t=" + Date.now();
    } catch {
      window.open(item.imageUrl, "_blank");
    }
  };

  const toggle = async (kind: FeedbackKind) => {
    if (!userId || !item.imageUrl) return;
    const next = feedback === kind ? null : kind;
    setLocal(next);
    if (!touched && next) { toast.success("Thanks for your feedback!"); setTouched(true); }
    const { error } = await setFeedback(userId, item.imageUrl, next, {
      imageId: item.imageId, prompt,
    });
    if (error) { toast.error("Couldn't save feedback"); setLocal(feedback); }
  };

  const handleUseAsInput = async () => {
    if (!item.imageUrl) return;
    setStaging(true);
    try {
      const dataUrl = await urlToDataUrl(item.imageUrl);
      stageInpaintSource(dataUrl);
      onUseAsInput?.(dataUrl);
      toast.success("Image loaded into Inpaint canvas");
    } catch { toast.error("Couldn't load image"); }
    finally { setStaging(false); }
  };

  return (
    <div className="glass rounded-xl overflow-hidden border border-border">
      {/* Image area */}
      <div className="aspect-square relative bg-black/30">
        {item.status === "pending" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
            <div className="relative">
              <div className="h-12 w-12 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
              <div className="absolute inset-0 rounded-full bg-primary/30 blur-2xl animate-pulse" />
            </div>
            <p className="text-xs text-white/40 animate-pulse">Processing on GPU…</p>
          </div>
        )}

        {item.status === "error" && (
          <div className="absolute inset-0 p-4">
            <div className="h-full w-full rounded-lg border border-[#3b82f6]/35 bg-[#0f1419]/90 backdrop-blur-md px-3 py-3 flex flex-col items-start justify-center gap-2">
              <AlertCircle className="h-5 w-5 text-[#60a5fa]" />
              <p className="text-xs text-[#dbeafe] line-clamp-3">{item.error ?? "Failed to generate"}</p>
              {onRetry && (
                <Button size="sm" variant="outline"
                  className="h-7 px-2 text-[11px] border-[#3b82f6]/50 hover:border-[#60a5fa]"
                  onClick={onRetry}>
                  Retry
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Generated image — click to fullscreen */}
        {item.status === "done" && item.imageUrl && (
          <motion.img
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
            src={item.imageUrl}
            alt={prompt}
            className="absolute inset-0 w-full h-full object-cover cursor-zoom-in"
            onClick={() => setFullscreen(true)}
            title="Click to view fullscreen"
          />
        )}

        {/* Fullscreen modal — rendered via portal to escape overflow:hidden */}
        {fullscreen && item.imageUrl && createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center"
            style={{background: "rgba(0,0,0,0.95)", backdropFilter: "blur(12px)"}}
            onClick={() => setFullscreen(false)}
          >
            <button
              onClick={() => setFullscreen(false)}
              className="absolute top-4 right-4 h-11 w-11 rounded-full bg-white/15 hover:bg-white/30 flex items-center justify-center text-white text-lg font-bold transition-all z-10 border border-white/20"
            >
              ✕
            </button>
            <img
              src={item.imageUrl}
              alt={prompt}
              className="w-screen h-screen object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </div>,
          document.body
        )}
      </div>

      {/* Controls + Accuracy badge */}
      {item.status === "done" && item.imageUrl && (
        <>
          <div className="p-2.5 flex flex-wrap items-center gap-1.5">
            <Button size="icon" variant="outline" className="h-8 w-8"
              onClick={handleDownload} title="Download">
              <Download className="h-3.5 w-3.5" />
            </Button>

            {showUseAsInput && (
              <Button size="sm" variant="outline" className="h-8 px-2.5 text-xs"
                onClick={handleUseAsInput} disabled={staging} title={useAsInputLabel}>
                {staging
                  ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  : <Wand2 className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline ml-1">{useAsInputLabel}</span>
              </Button>
            )}

            <div className="ml-auto flex gap-1">
              <Button size="icon" variant="outline"
                className={`h-8 w-8 ${feedback === "like"
                  ? "border-primary text-primary bg-primary/10" : ""}`}
                onClick={() => toggle("like")} title="Like">
                <ThumbsUp className={`h-3.5 w-3.5 ${feedback === "like" ? "fill-current" : ""}`} />
              </Button>
              <Button size="icon" variant="outline"
                className={`h-8 w-8 ${feedback === "dislike"
                  ? "border-destructive text-destructive bg-destructive/10" : ""}`}
                onClick={() => toggle("dislike")} title="Dislike">
                <ThumbsDown className={`h-3.5 w-3.5 ${feedback === "dislike" ? "fill-current" : ""}`} />
              </Button>
            </div>
          </div>

          {/* Real-time accuracy metrics panel */}
          {item.accuracy && (
            <div className="px-2.5 pb-2.5">
              <AccuracyBadge data={item.accuracy} />
            </div>
          )}
        </>
      )}
    </div>
  );
}