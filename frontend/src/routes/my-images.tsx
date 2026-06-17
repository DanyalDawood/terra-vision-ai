// ============================================================
// FILE: frontend/src/routes/my-images.tsx  (UPDATED — uses FastAPI)
// ============================================================
import { createFileRoute, Navigate, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Loader2,
  Search,
  Trash2,
  Download,
  Eye,
  Sparkles,
  Image as ImageIcon,
  Wand2,
  ThumbsUp,
  ThumbsDown,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import * as api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { AuroraBackground } from "@/components/AuroraBackground";
import { stageInpaintSource, urlToDataUrl } from "@/lib/inpaint-transfer";
import { fetchFeedbackMap, setFeedback, type FeedbackKind } from "@/lib/feedback";

export const Route = createFileRoute("/my-images")({
  head: () => ({
    meta: [
      { title: "My Images — Terra Vision AI" },
      { name: "description", content: "Your personal gallery of AI-generated landscapes." },
    ],
  }),
  component: MyImagesPage,
});

interface ImageRow {
  id: string;
  image_url: string;
  prompt: string;
  type: string;
  created_at: string | null;
}

function MyImagesPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [images, setImages] = useState<ImageRow[]>([]);
  const [loadingImages, setLoadingImages] = useState(true);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const [selected, setSelected] = useState<ImageRow | null>(null);
  const [feedbackMap, setFeedbackMapState] = useState<Record<string, FeedbackKind>>({});
  const [staging, setStaging] = useState<string | null>(null);
  const [feedbackTouched, setFeedbackTouched] = useState<Record<string, true>>({});

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const data = await api.fetchMyImages();
        setImages(data);
        const map = await fetchFeedbackMap(data.map((d) => d.image_url));
        setFeedbackMapState(map);
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Failed to load images";
        toast.error(msg);
      } finally {
        setLoadingImages(false);
      }
    })();
  }, [user]);

  if (loading)
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  if (!user) return <Navigate to="/login" search={{ redirect: "/my-images" }} />;

  const filtered = images
    .filter((i) => (i.prompt ?? "").toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      const ta = a.created_at ? +new Date(a.created_at) : 0;
      const tb = b.created_at ? +new Date(b.created_at) : 0;
      return sort === "newest" ? tb - ta : ta - tb;
    });

  const handleDelete = async (id: string) => {
    const prev = images;
    setImages((arr) => arr.filter((i) => i.id !== id));
    setSelected(null);
    try {
      await api.deleteMyImage(id);
      toast.success("Image deleted");
    } catch (e) {
      setImages(prev);
      const msg = e instanceof Error ? e.message : "Delete failed";
      toast.error(msg);
    }
  };

  const handleDownload = async (url: string) => {
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const u = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = u;
      a.download = `terra-${Date.now()}.png`;
      a.click();
      URL.revokeObjectURL(u);
    } catch {
      toast.error("Download failed");
    }
  };

  const handleUseAsInput = async (img: ImageRow) => {
    setStaging(img.id);
    try {
      const dataUrl = await urlToDataUrl(img.image_url);
      stageInpaintSource(dataUrl);
      toast.success("Image loaded into Inpaint canvas");
      navigate({ to: "/dashboard" });
    } catch {
      toast.error("Couldn't load image");
    } finally {
      setStaging(null);
    }
  };

  const toggleFeedback = async (img: ImageRow, kind: FeedbackKind) => {
    if (!user) return;
    const current = feedbackMap[img.image_url] ?? null;
    const next = current === kind ? null : kind;
    setFeedbackMapState((m) => {
      const copy = { ...m };
      if (next) copy[img.image_url] = next;
      else delete copy[img.image_url];
      return copy;
    });
    const { error } = await setFeedback(user.id, img.image_url, next, {
      imageId: img.id,
      prompt: img.prompt,
    });
    if (error) toast.error("Couldn't save feedback");
    if (next && !feedbackTouched[img.image_url]) {
      toast.success("Thanks for your feedback!");
      setFeedbackTouched((prev) => ({ ...prev, [img.image_url]: true }));
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)]">
      <AuroraBackground className="opacity-40" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-end justify-between flex-wrap gap-4 mb-8">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-gradient">My Images</h1>
            <p className="text-muted-foreground mt-1">
              {images.length} creation{images.length === 1 ? "" : "s"} in your studio.
            </p>
          </div>
          <Button variant="hero" asChild>
            <Link to="/dashboard">
              <Sparkles className="h-4 w-4" /> New creation
            </Link>
          </Button>
        </div>

        <div className="glass rounded-xl p-3 mb-6 flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by prompt..."
              className="pl-9 bg-input/40 border-border"
            />
          </div>
          <Select value={sort} onValueChange={(v) => setSort(v as "newest" | "oldest")}>
            <SelectTrigger className="w-40 bg-input/40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest first</SelectItem>
              <SelectItem value="oldest">Oldest first</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {loadingImages ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-square rounded-2xl bg-muted/30 animate-shimmer" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState hasImages={images.length > 0} />
        ) : (
          <motion.div layout className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <AnimatePresence>
              {filtered.map((img) => (
                <motion.div
                  key={img.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="group glass rounded-2xl overflow-hidden border border-border"
                >
                  <button
                    type="button"
                    onClick={() => setSelected(img)}
                    className="block w-full aspect-square overflow-hidden"
                  >
                    <img
                      src={img.image_url}
                      alt={img.prompt}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                  </button>
                  <div className="p-2">
                    <p className="text-xs line-clamp-2 mb-2">{img.prompt}</p>
                    <div className="flex flex-wrap gap-1">
                      <Button
                        size="icon"
                        variant="glass"
                        className="h-8 w-8"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelected(img);
                        }}
                        title="View"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="glass"
                        className="h-8 w-8"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDownload(img.image_url);
                        }}
                        title="Download"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="glass"
                        className="h-8 w-8"
                        disabled={staging === img.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleUseAsInput(img);
                        }}
                        title="Use as Inpaint Input"
                      >
                        {staging === img.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Wand2 className="h-3.5 w-3.5" />
                        )}
                      </Button>
                      <Button
                        size="icon"
                        variant="glass"
                        className={`h-8 w-8 ${
                          feedbackMap[img.image_url] === "like"
                            ? "border-primary text-primary bg-primary/10"
                            : ""
                        }`}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFeedback(img, "like");
                        }}
                        title="Like"
                      >
                        <ThumbsUp
                          className={`h-3.5 w-3.5 ${
                            feedbackMap[img.image_url] === "like" ? "fill-current" : ""
                          }`}
                        />
                      </Button>
                      <Button
                        size="icon"
                        variant="glass"
                        className={`h-8 w-8 ${
                          feedbackMap[img.image_url] === "dislike"
                            ? "border-destructive text-destructive bg-destructive/10"
                            : ""
                        }`}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFeedback(img, "dislike");
                        }}
                        title="Dislike"
                      >
                        <ThumbsDown
                          className={`h-3.5 w-3.5 ${
                            feedbackMap[img.image_url] === "dislike" ? "fill-current" : ""
                          }`}
                        />
                      </Button>
                      <Button
                        size="icon"
                        variant="glass"
                        className="h-8 w-8 hover:bg-destructive/30 hover:text-destructive-foreground ml-auto"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(img.id);
                        }}
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}

        <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
          <DialogContent className="max-w-4xl glass-strong border-border">
            {selected && (
              <div className="grid md:grid-cols-2 gap-5">
                <img src={selected.image_url} alt={selected.prompt} className="w-full rounded-xl" />
                <div className="flex flex-col">
                  <span className="text-xs text-muted-foreground">Prompt</span>
                  <p className="mt-1 text-sm">{selected.prompt}</p>
                  <span className="text-xs text-muted-foreground mt-4">Created</span>
                  <p className="text-sm">
                    {selected.created_at ? new Date(selected.created_at).toLocaleString() : "-"}
                  </p>
                  <span className="text-xs text-muted-foreground mt-4">Type</span>
                  <p className="text-sm capitalize">{selected.type}</p>
                  <div className="mt-auto pt-4 flex flex-wrap gap-2">
                    <Button
                      variant="hero"
                      size="sm"
                      onClick={() => handleDownload(selected.image_url)}
                    >
                      <Download className="h-4 w-4" /> Download
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={staging === selected.id}
                      onClick={() => handleUseAsInput(selected)}
                    >
                      {staging === selected.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Wand2 className="h-4 w-4" />
                      )}
                      Use as Input
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className={
                        feedbackMap[selected.image_url] === "like"
                          ? "border-primary text-primary bg-primary/10"
                          : ""
                      }
                      onClick={() => toggleFeedback(selected, "like")}
                    >
                      <ThumbsUp
                        className={`h-4 w-4 ${
                          feedbackMap[selected.image_url] === "like" ? "fill-current" : ""
                        }`}
                      />
                      Like
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className={
                        feedbackMap[selected.image_url] === "dislike"
                          ? "border-destructive text-destructive bg-destructive/10"
                          : ""
                      }
                      onClick={() => toggleFeedback(selected, "dislike")}
                    >
                      <ThumbsDown
                        className={`h-4 w-4 ${
                          feedbackMap[selected.image_url] === "dislike" ? "fill-current" : ""
                        }`}
                      />
                      Dislike
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDelete(selected.id)}
                    >
                      <Trash2 className="h-4 w-4" /> Delete
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

function EmptyState({ hasImages }: { hasImages: boolean }) {
  return (
    <div className="glass-strong rounded-3xl p-16 text-center">
      <ImageIcon className="mx-auto h-12 w-12 text-muted-foreground opacity-50" />
      <h3 className="mt-4 font-display text-xl font-semibold">
        {hasImages ? "No matches" : "No images yet"}
      </h3>
      <p className="mt-2 text-sm text-muted-foreground max-w-sm mx-auto">
        {hasImages
          ? "Try a different search term."
          : "Your gallery is a blank canvas. Create your first AI landscape now."}
      </p>
      {!hasImages && (
        <Button variant="hero" className="mt-6" asChild>
          <Link to="/dashboard">
            <Sparkles className="h-4 w-4" /> Create your first image
          </Link>
        </Button>
      )}
    </div>
  );
}