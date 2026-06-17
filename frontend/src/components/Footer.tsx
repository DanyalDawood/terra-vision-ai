import { Link } from "@tanstack/react-router";
import { Facebook, Github, Mail, Mountain } from "lucide-react";
import { useState } from "react";

export function Footer() {
  const [showTerms,   setShowTerms]   = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);

  return (
    <>
    <footer className="relative border-t border-[#1e3a8a]/40 bg-[#0a0a0f]/80 backdrop-blur-xl mt-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <Link to="/" className="flex items-center gap-2">
              <Mountain className="h-6 w-6 text-primary" />
              <span className="font-display text-lg font-bold">
                Terra<span className="text-gradient-primary">Vision</span>
              </span>
            </Link>
            <p className="mt-3 text-sm text-muted-foreground max-w-sm">
              AI-powered landscape art studio.
            </p>
          </div>
          <div>
            <h4 className="font-display text-sm font-semibold mb-2">Quick Links</h4>
            <ul className="space-y-1.5 text-sm text-muted-foreground">
              <li>
                <Link to="/" className="hover:text-[#93c5fd] transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-[#93c5fd] transition-colors">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link to="/samples" className="hover:text-[#93c5fd] transition-colors">
                  Samples
                </Link>
              </li>
              <li>
                <Link to="/help" className="hover:text-[#93c5fd] transition-colors">
                  Help
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="font-display text-sm font-semibold mb-2">Resources</h4>
            <ul className="space-y-1.5 text-sm text-muted-foreground">
              <li>
                <Link to="/contact" className="hover:text-[#93c5fd] transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <button onClick={() => setShowPrivacy(true)} className="hover:text-[#93c5fd] transition-colors text-left">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button onClick={() => setShowTerms(true)} className="hover:text-[#93c5fd] transition-colors text-left">
                  Terms
                </button>
              </li>
              <li className="pt-1">
                <a
                  href="https://github.com/DanyalDawood/terra-vision-studio"
                  target="_blank"
                  className="inline-flex items-center gap-1.5 hover:text-[#93c5fd] transition-colors"
                  aria-label="GitHub"
                >
                  <Github className="h-4 w-4" />
                  GitHub
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-6 pt-4 border-t border-[#1e3a8a]/40 text-xs text-muted-foreground flex flex-col sm:flex-row gap-3 justify-between sm:items-center">
          <p>© 2026 TerraVision AI. Final Year Project by Danyal.</p>
          <div className="flex items-center gap-4">
            <a
              href="https://facebook.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/50 transition-colors hover:text-blue-400 hover:drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]"
              aria-label="Facebook"
            >
              <Facebook className="h-5 w-5" />
            </a>
            <a
              href="https://github.com/DanyalDawood/terra-vision-studio"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/50 transition-colors hover:text-white hover:drop-shadow-[0_0_8px_rgba(255,255,255,0.4)]"
              aria-label="GitHub"
            >
              <Github className="h-5 w-5" />
            </a>
            <a
              href="mailto:contact@terravision.ai"
              className="text-white/50 transition-colors hover:text-blue-400 hover:drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]"
              aria-label="Email"
            >
              <Mail className="h-5 w-5" />
            </a>
          </div>
        </div>
      </div>
    </footer>

      {/* Terms Modal */}
      {showTerms && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)"}}
          onClick={() => setShowTerms(false)}>
          <div className="relative w-full max-w-lg rounded-2xl border border-white/10 shadow-2xl"
            style={{background: "linear-gradient(135deg, #0d1117 0%, #0a0e1a 100%)"}}
            onClick={(e) => e.stopPropagation()}>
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
            <div className="px-6 py-4 max-h-[60vh] overflow-y-auto space-y-4" style={{scrollbarWidth:"none"}}>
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
            <div className="px-6 pb-5 pt-3 border-t border-white/10">
              <button onClick={() => setShowTerms(false)}
                className="w-full py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-white text-sm font-semibold transition-all">
                I Understand
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Privacy Modal */}
      {showPrivacy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)"}}
          onClick={() => setShowPrivacy(false)}>
          <div className="relative w-full max-w-lg rounded-2xl border border-white/10 shadow-2xl"
            style={{background: "linear-gradient(135deg, #0d1117 0%, #0a0e1a 100%)"}}
            onClick={(e) => e.stopPropagation()}>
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
            <div className="px-6 py-4 max-h-[60vh] overflow-y-auto space-y-4" style={{scrollbarWidth:"none"}}>
              {[
                ["1. Data We Collect", "We collect your name, email address, and images you upload for processing. We also store generated output images linked to your account."],
                ["2. How We Use Your Data", "Your data is used solely to provide the Terra Vision AI service — generating landscape visualizations based on your inputs."],
                ["3. Data Storage", "All data is stored locally on our servers. We do not send your personal data or images to third-party services except for AI processing."],
                ["4. Data Security", "Passwords are hashed using bcrypt and never stored in plain text. Access tokens expire after 7 days."],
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
            <div className="px-6 pb-5 pt-3 border-t border-white/10">
              <button onClick={() => setShowPrivacy(false)}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-all">
                I Understand
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}