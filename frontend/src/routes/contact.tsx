// ============================================================
// FILE: frontend/src/routes/contact.tsx  (UPDATED — no Supabase)
// ============================================================
// For the FYP demo we just show a success toast. Wire to a real
// backend endpoint later if you want messages persisted.
// ============================================================
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { motion } from "framer-motion";
import { Mail, Github, MessagesSquare, Loader2, Send, ExternalLink } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AuroraBackground } from "@/components/AuroraBackground";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Terra Vision AI" },
      { name: "description", content: "Get in touch with the Terra Vision AI team." },
    ],
  }),
  component: ContactPage,
});

const schema = z.object({
  name: z.string().trim().min(2, "Name is required").max(80),
  email: z.string().trim().email("Valid email required").max(255),
  subject: z.string().trim().min(2, "Subject required").max(140),
  message: z.string().trim().min(10, "Tell us a bit more").max(2000),
});

function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.errors[0].message);
      return;
    }
    setSubmitting(true);
    // Demo behaviour — pretend to send. Replace with a real API call if needed.
    await new Promise((r) => setTimeout(r, 600));
    setSubmitting(false);
    toast.success("Message sent — we'll get back to you soon.");
    setForm({ name: "", email: "", subject: "", message: "" });
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)]">
      <AuroraBackground className="opacity-40" />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-gradient">
            Get in touch
          </h1>
          <p className="mt-3 text-muted-foreground max-w-xl mx-auto">
            Questions, feedback, or collaboration ideas? We'd love to hear from you.
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-6">
          <motion.form
            onSubmit={submit}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="glass-strong rounded-2xl p-6 space-y-4"
          >
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="c-name">Name</Label>
                <Input
                  id="c-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="mt-1.5 bg-input/40"
                  required
                />
              </div>
              <div>
                <Label htmlFor="c-email">Email</Label>
                <Input
                  id="c-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="mt-1.5 bg-input/40"
                  required
                />
              </div>
            </div>
            <div>
              <Label htmlFor="c-subject">Subject</Label>
              <Input
                id="c-subject"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="mt-1.5 bg-input/40"
                required
              />
            </div>
            <div>
              <Label htmlFor="c-msg">Message</Label>
              <Textarea
                id="c-msg"
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="mt-1.5 min-h-40 bg-input/40 resize-none"
                required
              />
            </div>
            <Button type="submit" variant="hero" size="lg" className="w-full" disabled={submitting}>
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Send className="h-4 w-4" /> Send message
                </>
              )}
            </Button>
          </motion.form>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="space-y-4"
          >
            <div className="glass-strong rounded-2xl p-6">
              <h3 className="font-display font-semibold text-lg mb-4">Contact info</h3>
              <ul className="space-y-3 text-sm">
                <li className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center">
                    <Mail className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs">Email</p>
                    <a href="mailto:hello@terravision.ai" className="hover:text-primary">
                      hello@terravision.ai
                    </a>
                  </div>
                </li>
                <li className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center">
                    <MessagesSquare className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs">Support hours</p>
                    <p>Mon–Fri, 9am–6pm UTC</p>
                  </div>
                </li>
                <li className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center">
                    <Github className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs">Project</p>
                    <a
                      href="https://github.com/DanyalDawood"
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-primary inline-flex items-center gap-1"
                    >
                      View on GitHub <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </li>
              </ul>
            </div>

            <div className="glass-strong rounded-2xl p-6 relative overflow-hidden">
              <div className="absolute inset-0 bg-aurora opacity-50" />
              <div className="relative">
                <h3 className="font-display font-semibold text-lg mb-2">About the project</h3>
                <p className="text-sm text-muted-foreground">
                  Terra Vision AI is a final-year project exploring AI-driven landscape generation
                  and image inpainting. Built with care, and a love for distant horizons.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}