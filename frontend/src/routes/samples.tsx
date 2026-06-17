import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AuroraBackground } from "@/components/AuroraBackground";
import { stageInpaintSource, urlToDataUrl } from "@/lib/inpaint-transfer";

export const Route = createFileRoute("/samples")({
  head: () => ({
    meta: [
      { title: "Sample Gallery — Terra Vision AI" },
      {
        name: "description",
        content: "Curated AI landscape examples to inspire your next creation.",
      },
    ],
  }),
  component: SamplesPage,
});

interface Sample {
  id: string;
  category: "Mountains" | "Gardens" | "Coastal" | "Sunset" | "Aurora";
  imageUrl: string;
  prompt: string;
  style?: string;
}

const samples: Sample[] = [
  {
    id: "m1",
    category: "Mountains",
    imageUrl: "http://localhost:8000/static/images/upscaled_0_src_612f333fa7ad4684887c40b3e43ce3b2.png",
    prompt: "Snow-capped mountain peaks at sunrise with golden light piercing morning mist",
    style: "Photorealistic",
  },
  {
    id: "m2",
    category: "Mountains",
    imageUrl: "http://localhost:8000/static/images/upscaled_0_src_094992468aeb43c39fe04ce3972db438.png",
    prompt: "Dramatic alpine valley with jagged cliffs and a winding river below",
    style: "Cinematic",
  },
  {
    id: "m3",
    category: "Mountains",
    imageUrl: "http://localhost:8000/static/images/upscaled_0_src_8f3eaa9fea8b44168c8edfa95e72ff80.png",
    prompt: "Glacial mountain pass with turquoise lake and crisp high-altitude atmosphere",
    style: "Photorealistic",
  },
  {
    id: "f1",
    category: "Gardens",
    imageUrl: "http://localhost:8000/static/images/upscaled_0_src_bb4e5dde40724b3bbe959e6d7364d5c4.png",
    prompt: "brick pathway through blooming rose garden",
    style: "Photorealistic",
  },
  {
    id: "f2",
    category: "Gardens",
    imageUrl: "http://localhost:8000/static/images/upscaled_0_src_452b483d0fcd489fb1953140173aac94.png",
    prompt: "outdoor patio with stone paving and garden furniture",
    style: "Photorealistic",
  },
  {
    id: "f3",
    category: "Gardens",
    imageUrl: "http://localhost:8000/static/images/upscaled_0_src_ec5bb5343ac441b39034ed7843eee35c.png",
    prompt: "outdoor patio with stone paving and garden furniture",
    style: "Oil Painting",
  },
  {
    id: "c1",
    category: "Coastal",
    imageUrl: "http://localhost:8000/static/images/upscaled_0_src_f571831f16824f5b8c9e08c8d8473276.png",
    prompt: "Sea cliffs meeting rough ocean waves beneath dramatic cloud cover",
    style: "Cinematic",
  },
  {
    id: "c2",
    category: "Coastal",
    imageUrl: "http://localhost:8000/static/images/upscaled_0_src_d72d7401f06c4c22afed61b5893609c6.png",
    prompt: "Tropical turquoise shoreline with white sand and shallow coral waters",
    style: "Photorealistic",
  },
  {
    id: "c3",
    category: "Coastal",
    imageUrl: "http://localhost:8000/static/images/upscaled_0_src_7e8582964b7e4e5c94495df74f8bd474.png",
    prompt: "Black sand volcanic beach with basalt columns and stormy blue sea",
    style: "Photorealistic",
  },
  {
    id: "s1",
    category: "Sunset",
    imageUrl: "http://localhost:8000/static/images/upscaled_0_src_f08e604ebdf64c5f8d28fe8bc1b1d7f2.png",
    prompt: "Golden sunset over rolling hills with warm haze and long shadows",
    style: "Cinematic",
  },
  {
    id: "s2",
    category: "Sunset",
    imageUrl: "http://localhost:8000/static/images/upscaled_0_src_c128aeaba3ce4557a4f7406ed81ef335.png",
    prompt: "Desert dunes at twilight with amber highlights and purple horizon glow",
    style: "Photorealistic",
  },
  {
    id: "a1",
    category: "Aurora",
    imageUrl: "http://localhost:8000/static/images/upscaled_0_src_5de20042edac4a03b2f73b29a9dd0de6.png",
    prompt: "Northern lights over a frozen fjord with reflective still water",
    style: "Fantasy",
  },
  {
    id: "a2",
    category: "Aurora",
    imageUrl: "http://localhost:8000/static/images/upscaled_0_src_2afb5e3047594bbd8a9f86e57a7594f8.png",
    prompt: "Vivid green and violet aurora over snowy peaks under a star-filled sky",
    style: "Cinematic",
  },
  {
    id: "a3",
    category: "Aurora",
    imageUrl: "http://localhost:8000/static/images/upscaled_0_src_fc4501e896ba4948a02dd6d8001ee555.png",
    prompt: "Arctic tundra nightscape with aurora curtains and distant mountain silhouettes",
    style: "Photorealistic",
  },
];

const categories = ["All", "Mountains", "Gardens", "Coastal", "Sunset", "Aurora"];

async function tryAsInput(sample: Sample, navigate: ReturnType<typeof useNavigate>) {
  try {
    const dataUrl = await urlToDataUrl(sample.imageUrl);
    stageInpaintSource(dataUrl);
    sessionStorage.setItem("tv-prefill-prompt", sample.prompt);
    toast.success("Image loaded into Inpaint canvas");
    navigate({ to: "/dashboard" });
  } catch {
    toast.error("Couldn't prepare image");
  }
}

function SamplesPage() {
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState<Sample | null>(null);
  const navigate = useNavigate();

  const filtered = filter === "All" ? samples : samples.filter((s) => s.category === filter);

  return (
    <div className="relative min-h-[calc(100vh-4rem)]">
      <AuroraBackground className="opacity-40" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-gradient">
            Sample Visions
          </h1>
          <p className="mt-3 text-muted-foreground max-w-xl mx-auto">
            Browse curated landscapes generated with Terra Vision. Click any sample to use its
            prompt.
          </p>
        </motion.div>

        <div className="flex flex-wrap gap-2 justify-center mb-8">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setFilter(c)}
              className={`px-4 py-1.5 rounded-full text-sm border transition-all ${
                filter === c
                  ? "bg-primary border-primary text-primary-foreground shadow-[var(--shadow-glow)]"
                  : "glass border-border hover:border-primary/40 text-muted-foreground hover:text-foreground"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <motion.div layout className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filtered.map((s, i) => (
            <motion.button
              key={s.id}
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.04 }}
              whileHover={{ y: -4 }}
              onClick={() => setSelected(s)}
              className="group relative aspect-square rounded-2xl overflow-hidden glass-strong text-left"
            >
              <SampleImage src={s.imageUrl} alt={s.prompt} />
              <div className="absolute top-3 left-3 glass rounded-full px-2.5 py-0.5 text-[11px]">
                {s.category}
              </div>
              <div className="absolute inset-x-3 bottom-3 glass rounded-lg p-2.5 opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all">
                <p className="text-xs line-clamp-3">{s.prompt}</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2 h-7 text-[11px] border-primary/40 hover:border-primary hover:shadow-[var(--shadow-glow)]"
                  onClick={(e) => {
                    e.stopPropagation();
                    void tryAsInput(s, navigate);
                  }}
                >
                  <Wand2 className="h-3 w-3" /> Try as Input
                </Button>
              </div>
            </motion.button>
          ))}
        </motion.div>

        {selected && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
            onClick={() => setSelected(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass-strong rounded-3xl max-w-2xl w-full p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={selected.imageUrl}
                alt={selected.prompt}
                className="aspect-video w-full rounded-xl object-cover mb-4"
              />
              <p className="text-xs text-muted-foreground">{selected.category}</p>
              <p className="mt-1 text-sm leading-relaxed">{selected.prompt}</p>
              {selected.style && (
                <p className="mt-1 text-xs text-[#93c5fd]">Style: {selected.style}</p>
              )}
              <div className="mt-5 flex flex-wrap gap-2">
                <Button
                  variant="hero"
                  onClick={() => {
                    sessionStorage.setItem("tv-prefill-prompt", selected.prompt);
                    navigate({ to: "/dashboard" });
                  }}
                >
                  <Sparkles className="h-4 w-4" /> Try this prompt
                </Button>
                <Button
                  variant="outline"
                  onClick={() => void tryAsInput(selected, navigate)}
                >
                  <Wand2 className="h-4 w-4" /> Try as Input
                </Button>
                <Button variant="ghost" onClick={() => setSelected(null)}>
                  Close
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
}

function SampleImage({ src, alt }: { src: string; alt: string }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <>
      {!loaded && <div className="absolute inset-0 animate-pulse bg-[#0f1419]" />}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0f]/85 via-[#0a0a0f]/20 to-transparent" />
    </>
  );
}
