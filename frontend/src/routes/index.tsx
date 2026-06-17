import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  Sparkles,
  Wand2,
  Layers,
  Download,
  ArrowRight,
  Mountain,
  PenTool,
  Image as ImageIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AuroraBackground } from "@/components/AuroraBackground";
import { useAuth } from "@/lib/auth";
import { useEffect } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Terra Vision AI — Transform Landscapes with AI" },
      {
        name: "description",
        content:
          "AI landscape art studio. Generate stunning vistas, edit with smart inpainting, and build a personal gallery of horizons.",
      },
      { property: "og:title", content: "Terra Vision AI — Transform Landscapes with AI" },
      {
        property: "og:description",
        content: "AI landscape art studio. Generate vistas with a prompt.",
      },
    ],
  }),
  component: HomePage,
});

const features = [
  {
    icon: Sparkles,
    title: "AI-Powered Generation",
    desc: "Type a prompt, summon a landscape. State-of-the-art image models tuned for natural scenes.",
  },
  {
    icon: Wand2,
    title: "Smart Inpainting",
    desc: "Mask any area and reimagine it — replace skies, add mountains, transform seasons in seconds.",
  },
  {
    icon: Layers,
    title: "Tuned for Landscapes",
    desc: "Optimized prompting and parameters built specifically for terrains, weather, and atmospheres.",
  },
  {
    icon: Download,
    title: "Save & Download",
    desc: "Every creation lives in your gallery. Download in high-res or reuse as input for new edits.",
  },
];

const steps = [
  { icon: PenTool, title: "Describe", desc: "Write a prompt of what you imagine." },
  { icon: Sparkles, title: "Generate", desc: "AI paints your landscape in seconds." },
  { icon: Download, title: "Download", desc: "Save, share, or refine further." },
];

function HomePage() {
  const { user } = useAuth();
  // Home page — accessible to all users whether logged in or not

  return (
    <div className="relative">
      {/* Hero */}
      <section className="relative min-h-[88vh] flex items-center overflow-hidden">
        <AuroraBackground />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="relative z-10 max-w-3xl"
          >
            <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 text-xs text-muted-foreground mb-6">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              AI Landscape Art Studio
            </div>
            <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold leading-[1.05] tracking-tight">
              Transform <span className="text-gradient-primary">Landscapes</span>
              <br />
              with AI
            </h1>
            <p className="mt-6 text-lg text-muted-foreground max-w-xl">
              From mist-veiled peaks to neon coastlines — describe a vista and watch it materialize
              in moments. A premium studio for prompt-driven landscape creation.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button variant="hero" size="xl" asChild>
                <Link to="/signup">
                  Start Creating
                  <ArrowRight className="ml-1 h-5 w-5" />
                </Link>
              </Button>
              <Button variant="glass" size="xl" asChild>
                <Link to="/samples">
                  <ImageIcon className="mr-1 h-5 w-5" />
                  View Samples
                </Link>
              </Button>
            </div>
          </motion.div>

        </div>
      </section>

      {/* Features */}
      <section className="relative py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-14"
          >
            <h2 className="font-display text-4xl sm:text-5xl font-bold text-gradient">
              Built for breathtaking
            </h2>
            <p className="mt-4 text-muted-foreground max-w-xl mx-auto">
              Every feature crafted to turn imagination into vistas.
            </p>
          </motion.div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.08 }}
                className="group relative glass rounded-2xl p-6 hover:border-primary/40 transition-all hover:-translate-y-1"
              >
                <div className="absolute -inset-px rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity bg-gradient-to-br from-primary/20 to-transparent pointer-events-none" />
                <div className="relative">
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary/15 border border-primary/30 mb-4 group-hover:bg-primary/25 transition-colors">
                    <f.icon className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="font-display font-semibold mb-1.5">{f.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="relative py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-14"
          >
            <h2 className="font-display text-4xl sm:text-5xl font-bold">
              Three steps to a <span className="text-gradient-primary">vista</span>
            </h2>
          </motion.div>

          <div className="relative grid md:grid-cols-3 gap-6">
            <div className="hidden md:block absolute top-12 left-[16%] right-[16%] h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
            {steps.map((s, i) => (
              <motion.div
                key={s.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="relative text-center"
              >
                <div className="relative mx-auto h-24 w-24 rounded-2xl glass-strong flex items-center justify-center mb-5 animate-pulse-glow">
                  <s.icon className="h-9 w-9 text-primary" />
                  <div className="absolute -top-2 -right-2 h-7 w-7 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">
                    {i + 1}
                  </div>
                </div>
                <h3 className="font-display text-lg font-semibold mb-1.5">{s.title}</h3>
                <p className="text-sm text-muted-foreground">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Sample preview strip */}
      <section className="relative py-20 overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mb-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex items-end justify-between"
          >
            <div>
              <h2 className="font-display text-4xl font-bold">Visions in motion</h2>
              <p className="text-muted-foreground mt-2">A glimpse of what's possible.</p>
            </div>
            <Button variant="outline" asChild className="hidden sm:inline-flex">
              <Link to="/samples">
                Explore gallery <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </motion.div>
        </div>
        <div className="relative">
          <div className="flex gap-4 animate-[scroll_40s_linear_infinite] hover:[animation-play-state:paused]">
            {[...Array(2)].flatMap((_, dup) =>
              [
                "http://localhost:8000/static/images/upscaled_0_src_bb4e5dde40724b3bbe959e6d7364d5c4.png",
                "http://localhost:8000/static/images/upscaled_0_src_452b483d0fcd489fb1953140173aac94.png",
                "http://localhost:8000/static/images/upscaled_0_src_8b848d2fbcd54ba595bba8bf986aaab1.png",
                "http://localhost:8000/static/images/upscaled_0_src_8f3eaa9fea8b44168c8edfa95e72ff80.png",
                "http://localhost:8000/static/images/upscaled_0_src_00892544ddd94aa1a196f17cf7620a1e.png",
                "http://localhost:8000/static/images/upscaled_0_src_b006889f16ec4a15a6f0afc47649ac7a.png",
              ].map((imgUrl, i) => (
                <div
                  key={`${dup}-${i}`}
                  className="shrink-0 w-72 h-48 rounded-2xl glass-strong overflow-hidden relative"
                >
                  <img
                    src={imgUrl}
                    alt={`Sample landscape ${i + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-3 left-3 right-3 glass rounded-lg p-2 text-xs">
                    <Mountain className="inline h-3 w-3 mr-1" />
                    Sample landscape #{i + 1}
                  </div>
                </div>
              )),
            )}
          </div>
          <style>{`@keyframes scroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }`}</style>
        </div>
      </section>

      {/* CTA */}
      <section className="relative py-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="relative glass-strong rounded-3xl p-12 text-center overflow-hidden"
          >
            <div className="absolute inset-0 bg-aurora opacity-60" />
            <div className="relative">
              <h2 className="font-display text-4xl sm:text-5xl font-bold text-gradient">
                Ready to paint your horizon?
              </h2>
              <p className="mt-4 text-muted-foreground max-w-md mx-auto">
                Join Terra Vision and create your first AI landscape in under a minute.
              </p>
              <Button variant="hero" size="xl" asChild className="mt-8">
                <Link to="/signup">
                  Get started free <ArrowRight className="ml-1 h-5 w-5" />
                </Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

    </div>
  );
}