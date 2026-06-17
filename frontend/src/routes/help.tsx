import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { AuroraBackground } from "@/components/AuroraBackground";

export const Route = createFileRoute("/help")({
  head: () => ({
    meta: [
      { title: "Help — Terra Vision AI" },
      { name: "description", content: "Guides and tips for getting the best results from Terra Vision AI." },
    ],
  }),
  component: HelpPage,
});

const sections = [
  { id: "getting-started", title: "Getting Started" },
  { id: "prompts", title: "Writing Good Prompts" },
  { id: "inpainting", title: "Using Inpainting" },
  { id: "advanced", title: "Advanced Settings" },
  { id: "managing", title: "Managing Your Images" },
  { id: "faq", title: "FAQ" },
  { id: "troubleshooting", title: "Troubleshooting" },
];

function HelpPage() {
  return (
    <div className="relative min-h-[calc(100vh-4rem)]">
      <AuroraBackground className="opacity-30" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10"
        >
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-gradient">
            Help & Guides
          </h1>
          <p className="mt-3 text-muted-foreground max-w-2xl">
            Everything you need to master Terra Vision — from your first prompt to advanced inpainting.
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-[220px_1fr] gap-10">
          <aside className="hidden lg:block">
            <nav className="sticky top-24 glass rounded-xl p-3">
              {sections.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  className="block px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-white/5 rounded-md transition-colors"
                >
                  {s.title}
                </a>
              ))}
            </nav>
          </aside>

          <div className="space-y-12 max-w-3xl">
            <Section id="getting-started" title="Getting Started">
              <p>
                Welcome to Terra Vision AI. To begin, create an account and head to the Dashboard. The studio
                has two modes:
              </p>
              <ul>
                <li><strong>Generate</strong> — turn a text prompt into a fresh landscape.</li>
                <li><strong>Inpaint</strong> — upload an image, mask an area, and reimagine just that region.</li>
              </ul>
              <p>Every creation is saved automatically to <em>My Images</em>.</p>
            </Section>

            <Section id="prompts" title="Writing Good Prompts">
              <p>Strong prompts describe <em>subject</em>, <em>setting</em>, <em>lighting</em>, and <em>style</em>.</p>
              <CalloutTip>
                Layer details like time of day, weather, and mood. The more sensory the better.
              </CalloutTip>
              <CodeBlock>
                ❌ Weak: "a mountain"<br />
                ✅ Strong: "Snow-capped Himalayan peaks at dawn, alpine wildflowers in foreground, golden god-rays piercing low clouds, cinematic, ultra detail"
              </CodeBlock>
            </Section>

            <Section id="inpainting" title="Using Inpainting">
              <ol>
                <li>Upload a source image.</li>
                <li>Paint the region you want to change with the brush tool.</li>
                <li>Describe what should appear in the masked area.</li>
                <li>Click <strong>Inpaint</strong> and let the model reimagine.</li>
              </ol>
              <CalloutTip>
                Use <strong>Undo</strong> and <strong>Clear</strong> to refine your mask before generating.
              </CalloutTip>
            </Section>

            <Section id="advanced" title="Advanced Settings">
              <p><strong>Inference steps</strong>: more steps = more refinement (slower). 30 is a great default.</p>
              <p><strong>Guidance scale</strong>: how strictly the model follows your prompt. 7-10 is balanced; higher values force literal adherence.</p>
              <p><strong>Seed</strong>: the same seed + prompt produces the same image. Randomize for variety.</p>
            </Section>

            <Section id="managing" title="Managing Your Images">
              <p>
                In <em>My Images</em>, you can search by prompt, sort by date, view full-size with metadata, download,
                or delete. Click an image to open its modal.
              </p>
            </Section>

            <Section id="faq" title="FAQ">
              <Accordion type="single" collapsible className="glass-strong rounded-xl px-4">
                <AccordionItem value="a">
                  <AccordionTrigger>Are my images private?</AccordionTrigger>
                  <AccordionContent>
                    Only you can see your gallery. Image URLs are unguessable but technically public.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="b">
                  <AccordionTrigger>Can I use the images commercially?</AccordionTrigger>
                  <AccordionContent>
                    Generally yes — but check the underlying model's license for your use case.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="c">
                  <AccordionTrigger>How long does generation take?</AccordionTrigger>
                  <AccordionContent>
                    Typically 5–15 seconds. The first request after idle may take a bit longer (model warm-up).
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </Section>

            <Section id="troubleshooting" title="Troubleshooting">
              <p><strong>Generation failed</strong>: try again. Refine your prompt or reduce inference steps.</p>
              <p><strong>Slow first request</strong>: the model is warming up — subsequent generations will be fast.</p>
              <p><strong>Image looks off</strong>: increase guidance scale, or add a negative prompt to exclude unwanted elements.</p>
            </Section>
          </div>
        </div>
      </div>
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="font-display text-2xl font-bold mb-3">{title}</h2>
      <div className="prose prose-invert prose-sm max-w-none text-muted-foreground space-y-3 [&_strong]:text-foreground [&_em]:text-foreground/80">
        {children}
      </div>
    </section>
  );
}

function CalloutTip({ children }: { children: React.ReactNode }) {
  return (
    <div className="glass border-l-2 border-primary rounded-r-lg p-3 text-sm">
      💡 {children}
    </div>
  );
}

function CodeBlock({ children }: { children: React.ReactNode }) {
  return (
    <pre className="glass-strong rounded-lg p-4 text-xs leading-relaxed text-foreground overflow-x-auto whitespace-pre-wrap">
      {children}
    </pre>
  );
}
