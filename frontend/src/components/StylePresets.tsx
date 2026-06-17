import { motion } from "framer-motion";
import { Ban, Check, Sparkles } from "lucide-react";

export interface StylePreset {
  id: string;
  name: string;
  keywords: string;
  thumbUrl: string | null;
}

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: "none",
    name: "No Preset",
    keywords: "",
    thumbUrl: null,
  },
  {
    id: "photorealistic",
    name: "Photorealistic",
    keywords: "photorealistic garden, professional landscape photography, natural sunlight, ultra detailed, 8k resolution, sharp focus, vivid colors",
    thumbUrl: "https://picsum.photos/seed/tvphoto/200/200",
  },
  {
    id: "cinematic",
    name: "Cinematic",
    keywords: "cinematic shot, dramatic lighting, film grain, anamorphic, color graded",
    thumbUrl: "https://picsum.photos/seed/tvcine/200/200",
  },
  {
    id: "oil-painting",
    name: "Oil Painting",
    keywords: "oil painting, textured brushstrokes, classical art style, canvas texture",
    thumbUrl: "https://picsum.photos/seed/tvoil/200/200",
  },
   {
    id: "formal-english",
    name: "English Garden",
    keywords: "formal english garden, symmetrical hedgerows, rose bushes in bloom, stone pathways, classic landscape design, manicured topiary",
    thumbUrl: "https://images.unsplash.com/photo-1501004318641-b39e6451bec6?w=200&h=200&fit=crop",
  },
  {
    id: "anime",
    name: "Anime / Ghibli",
    keywords: "anime style, studio ghibli inspired, soft colors, hand-drawn",
    thumbUrl: "https://picsum.photos/seed/tvanime/200/200",
  },
  {
    id: "cyberpunk",
    name: "Cyberpunk",
    keywords: "cyberpunk, neon lights, futuristic, blade runner aesthetic, vibrant",
    thumbUrl: "https://picsum.photos/seed/tvcyber/200/200",
  },
  {
    id: "fantasy",
    name: "Fantasy",
    keywords: "fantasy art, magical, ethereal, mystical atmosphere, detailed",
    thumbUrl: "https://picsum.photos/seed/tvfantasy/200/200",
  },
  {
    id: "minimalist",
    name: "Minimalist",
    keywords: "minimalist, clean composition, simple, low detail, calm",
    thumbUrl: "https://picsum.photos/seed/tvminimal/200/200",
  },
];

export function applyStyle(prompt: string, presetId: string): string {
  const preset = STYLE_PRESETS.find((p) => p.id === presetId);
  if (!preset || !preset.keywords) return prompt;
  return `${prompt}, ${preset.keywords}`;
}

interface Props {
  value: string;
  onChange: (id: string) => void;
}

export function StylePresetPicker({ value, onChange }: Props) {
  return (
    <div className="grid grid-cols-2 sm:flex gap-2.5 overflow-x-auto pb-2 -mx-1 px-1 snap-x scrollbar-hidden">
      {STYLE_PRESETS.map((preset) => {
        const active = preset.id === value;
        return (
          <motion.button
            key={preset.id}
            type="button"
            onClick={() => onChange(preset.id)}
            whileTap={{ scale: 0.97 }}
            className={`relative shrink-0 snap-start w-full sm:w-32 rounded-xl overflow-hidden border text-left transition-all ${
              active
                ? "border-primary shadow-[var(--shadow-glow)]"
                : "border-border hover:border-primary/50"
            }`}
          >
            <div className="h-20 w-full relative bg-[#0a0a0f]">
              {!preset.thumbUrl ? (
                <div className="absolute inset-0 bg-gradient-to-br from-[#0f1419] to-[#0a0a0f] flex items-center justify-center">
                  <div className="relative h-8 w-8 text-[#60a5fa]">
                    <Sparkles className="h-8 w-8" />
                    <Ban className="h-5 w-5 absolute -right-2 -bottom-2 text-white" />
                  </div>
                </div>
              ) : (
                <>
                  <img
                    src={preset.thumbUrl}
                    alt={`${preset.name} style`}
                    className="absolute inset-0 h-full w-full object-cover"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                </>
              )}
              {active && (
                <motion.div
                  layoutId="style-preset-check"
                  className="absolute top-1.5 right-1.5 h-5 w-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center"
                >
                  <Check className="h-3 w-3" />
                </motion.div>
              )}
            </div>
            <div className="px-2 py-1.5 bg-card/60 backdrop-blur-sm border-t border-primary/20">
              <p className="text-[11px] font-medium leading-tight text-white truncate">{preset.name}</p>
            </div>
          </motion.button>
        );
      })}
    </div>
  );
}
