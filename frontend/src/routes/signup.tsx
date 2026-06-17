import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import { Mountain, Loader2 } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { AuroraBackground } from "@/components/AuroraBackground";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Sign up — Terra Vision AI" },
      { name: "description", content: "Create a Terra Vision AI account and start generating landscapes." },
    ],
  }),
  component: SignupPage,
});

const schema = z
  .object({
    name: z.string().trim().min(2, "Enter your name").max(60),
    email: z.string().trim().email("Invalid email").max(255),
    password: z.string().min(8, "At least 8 characters").max(72),
    confirm: z.string(),
    terms: z.literal(true, { errorMap: () => ({ message: "You must accept the terms" }) }),
  })
  .refine((d) => d.password === d.confirm, {
    message: "Passwords don't match",
    path: ["confirm"],
  });

function SignupPage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [terms, setTerms] = useState(false);
  const [showTerms, setShowTerms]     = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) navigate({ to: "/dashboard" });
  }, [loading, user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({ name, email, password, confirm, terms });
    if (!parsed.success) {
      toast.error(parsed.error.errors[0].message);
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
        data: { name },
      },
    });
    setSubmitting(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Account created! Welcome to Terra Vision.");
    navigate({ to: "/dashboard" });
  };

  return (
    <>
    <div className="relative min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <AuroraBackground />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative w-full max-w-md"
      >
        <div className="glass-strong rounded-3xl p-8 shimmer-border">
          <Link to="/" className="flex items-center gap-2 justify-center mb-6">
            <Mountain className="h-7 w-7 text-primary" />
            <span className="font-display text-lg font-bold">
              Terra<span className="text-gradient-primary">Vision</span>
            </span>
          </Link>
          <h1 className="font-display text-2xl font-bold text-center">Create your studio</h1>
          <p className="text-sm text-muted-foreground text-center mt-1">
            Begin your journey into AI landscapes.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <div>
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5"
                placeholder="Jane Doe"
              />
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5"
                placeholder="At least 8 characters"
              />
            </div>
            <div>
              <Label htmlFor="confirm">Confirm password</Label>
              <Input
                id="confirm"
                type="password"
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="mt-1.5"
                placeholder="Repeat password"
              />
            </div>
            <label className="flex items-start gap-2 text-sm cursor-pointer">
              <Checkbox
                id="terms"
                checked={terms}
                onCheckedChange={(v) => setTerms(v === true)}
                className="mt-0.5"
              />
              <span className="text-muted-foreground">
                I agree to the{" "}
                <button type="button" onClick={() => setShowTerms(true)}
                  className="text-primary hover:underline">Terms</button>
                {" "}&amp;{" "}
                <button type="button" onClick={() => setShowPrivacy(true)}
                  className="text-primary hover:underline">Privacy Policy</button>.
              </span>
            </label>
            <Button type="submit" variant="hero" size="lg" className="w-full" disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create account"}
            </Button>
          </form>

          <p className="mt-6 text-sm text-center text-muted-foreground">
            Already have an account?{" "}
            <Link to="/login" className="text-primary hover:underline font-medium">
              Sign in
            </Link>
          </p>
        </div>
      </motion.div>
    </div>

      {/* Terms Modal */}
      {showTerms && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)"}}
          onClick={() => setShowTerms(false)}>
          <div className="relative w-full max-w-lg rounded-2xl border border-white/10 shadow-2xl"
            style={{background: "linear-gradient(135deg, #0d1117 0%, #0a0e1a 100%)"}}
            onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-lg bg-primary/20 flex items-center justify-center">
                  <span className="text-primary text-sm font-bold">T</span>
                </div>
                <h2 className="text-lg font-bold text-white">Terms of Service</h2>
              </div>
              <button onClick={() => setShowTerms(false)}
                className="h-7 w-7 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/50 hover:text-white transition-all">
                ✕
              </button>
            </div>
            {/* Content */}
            <div className="px-6 py-4 max-h-[60vh] overflow-y-auto space-y-4"
              style={{scrollbarWidth:"none"}}>
              {[
                ["1. Acceptance", "By using Terra Vision AI, you agree to these terms. If you do not agree, please do not use the service."],
                ["2. Use of Service", "Terra Vision AI is provided for personal and educational use. You may use it to generate and visualize landscape designs for your own projects."],
                ["3. User Content", "You retain ownership of images you upload. By uploading, you grant us permission to process them solely for generating your requested output."],
                ["4. Prohibited Use", "You may not use Terra Vision AI to generate harmful, illegal, or misleading content. Commercial resale of outputs without permission is prohibited."],
                ["5. Disclaimer", "Terra Vision AI is provided as-is for demonstration and educational purposes. We make no guarantees about the accuracy or suitability of generated designs."],
                ["6. Changes", "We reserve the right to update these terms at any time. Continued use constitutes acceptance of updated terms."],
                ["7. Contact", "For questions about these terms, contact us at hello@terravision.ai"],
              ].map(([title, body]) => (
                <div key={title} className="rounded-xl p-3.5" style={{background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.06)"}}>
                  <p className="text-xs font-semibold text-primary mb-1">{title}</p>
                  <p className="text-xs text-white/60 leading-relaxed">{body}</p>
                </div>
              ))}
            </div>
            {/* Footer */}
            <div className="px-6 pb-5 pt-3 border-t border-white/10">
              <button onClick={() => setShowTerms(false)}
                className="w-full py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-white text-sm font-semibold transition-all shadow-lg">
                I Understand
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Privacy Policy Modal */}
      {showPrivacy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)"}}
          onClick={() => setShowPrivacy(false)}>
          <div className="relative w-full max-w-lg rounded-2xl border border-white/10 shadow-2xl"
            style={{background: "linear-gradient(135deg, #0d1117 0%, #0a0e1a 100%)"}}
            onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
                  <span className="text-blue-400 text-sm font-bold">P</span>
                </div>
                <h2 className="text-lg font-bold text-white">Privacy Policy</h2>
              </div>
              <button onClick={() => setShowPrivacy(false)}
                className="h-7 w-7 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/50 hover:text-white transition-all">
                ✕
              </button>
            </div>
            {/* Content */}
            <div className="px-6 py-4 max-h-[60vh] overflow-y-auto space-y-4"
              style={{scrollbarWidth:"none"}}>
              {[
                ["1. Data We Collect", "We collect your name, email address, and images you upload for processing. We also store generated output images linked to your account."],
                ["2. How We Use Your Data", "Your data is used solely to provide the Terra Vision AI service — generating landscape visualizations based on your inputs."],
                ["3. Data Storage", "All data is stored locally on our servers. We do not send your personal data or images to third-party services except for AI processing."],
                ["4. Data Security", "Passwords are hashed using bcrypt and never stored in plain text. Access tokens expire after 7 days for your security."],
                ["5. Your Rights", "You can delete your generated images at any time from the My Images page. To delete your account, contact us at hello@terravision.ai"],
                ["6. Cookies", "We use localStorage to store your authentication token only. No tracking cookies or analytics are used."],
                ["7. Contact", "For privacy concerns, contact us at hello@terravision.ai"],
              ].map(([title, body]) => (
                <div key={title} className="rounded-xl p-3.5" style={{background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.06)"}}>
                  <p className="text-xs font-semibold text-blue-400 mb-1">{title}</p>
                  <p className="text-xs text-white/60 leading-relaxed">{body}</p>
                </div>
              ))}
            </div>
            {/* Footer */}
            <div className="px-6 pb-5 pt-3 border-t border-white/10">
              <button onClick={() => setShowPrivacy(false)}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-all shadow-lg">
                I Understand
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}