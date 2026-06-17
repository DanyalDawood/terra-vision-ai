// ============================================================
// FILE: frontend/src/components/AccuracyBadge.tsx
// Weights: Prompt Match 55% | Structure 5% | Quality 40%
// ============================================================

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Info } from "lucide-react";
import type { AccuracyData, AccuracyMetric } from "@/lib/api";

export type { AccuracyData };

interface Props { data: AccuracyData; }

// Animated counter 0 → target over 1.2s
function CountUp({ target, decimals = 1 }: { target: number; decimals?: number }) {
  const [value, setValue] = useState(0);
  const raf = useRef<number>(0);
  useEffect(() => {
    const start    = performance.now();
    const DURATION = 1200;
    const tick = (now: number) => {
      const t     = Math.min((now - start) / DURATION, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(parseFloat((eased * target).toFixed(decimals)));
      if (t < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, decimals]);
  return <>{value.toFixed(decimals)}</>;
}

function metricColor(s: number) {
  return s >= 85 ? "#22c55e" : s >= 70 ? "#3b82f6" : s >= 55 ? "#f59e0b" : "#ef4444";
}

function MetricBar({ metric, delay }: { metric: AccuracyMetric; delay: number }) {
  const color = metricColor(metric.score);
  return (
    <motion.div initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.35, delay }} className="space-y-1.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-medium text-white/80">{metric.label}</span>
          <span className="text-[9px] text-white/35 border border-white/10 rounded px-1 py-0.5">
            {metric.weight}
          </span>
        </div>
        <span className="text-[11px] font-mono tabular-nums" style={{ color }}>
          <CountUp target={metric.score} />%
        </span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-white/8 overflow-hidden">
        <motion.div className="h-full rounded-full" style={{ backgroundColor: color }}
          initial={{ width: 0 }} animate={{ width: `${metric.score}%` }}
          transition={{ duration: 1.1, delay: delay + 0.1, ease: [0.25, 0.1, 0.25, 1] }} />
      </div>
      <p className="text-[10px] text-white/35 leading-tight">{metric.description}</p>
    </motion.div>
  );
}

export function AccuracyBadge({ data }: Props) {
  const [expanded, setExpanded] = useState(false);
  const overall   = data.overall_accuracy;
  const ringColor = metricColor(overall);
  const R  = 18;
  const C  = 2 * Math.PI * R;
  const progress = ((100 - overall) / 100) * C;

  return (
    <div className="rounded-xl border border-white/10 bg-[#0a0e16]/80 backdrop-blur-sm overflow-hidden">
      {/* Header */}
      <button type="button" onClick={() => setExpanded(v => !v)}
        className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-white/4 transition-colors">
        {/* Ring gauge */}
        <div className="relative shrink-0 h-10 w-10">
          <svg viewBox="0 0 44 44" className="rotate-[-90deg] h-10 w-10">
            <circle cx="22" cy="22" r={R} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="3.5" />
            <motion.circle cx="22" cy="22" r={R} fill="none" stroke={ringColor}
              strokeWidth="3.5" strokeLinecap="round" strokeDasharray={C}
              initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: progress }}
              transition={{ duration: 1.3, ease: [0.25, 0.1, 0.25, 1] }} />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-[10px] font-bold font-mono" style={{ color: ringColor }}>
              <CountUp target={overall} />
            </span>
          </div>
        </div>

        <div className="flex-1 text-left min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-white/90">AI Accuracy Score</span>
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full"
              style={{ color: ringColor, background: `${ringColor}22`, border: `1px solid ${ringColor}44` }}>
              {data.grade}
            </span>
          </div>
          <p className="text-[10px] text-white/40 mt-0.5">Prompt · Structure · Quality</p>
        </div>

        <ChevronDown className="h-3.5 w-3.5 text-white/30 shrink-0 transition-transform duration-200"
          style={{ transform: expanded ? "rotate(180deg)" : "rotate(0deg)" }} />
      </button>

      {/* Expandable detail panel */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22, ease: "easeOut" }}
            className="overflow-hidden">
            <div className="px-3 pb-3 space-y-3 border-t border-white/6">
              {/* Metric bars */}
              <div className="pt-3 space-y-3">
                <MetricBar metric={data.metrics.prompt_match}           delay={0.05} />
                <MetricBar metric={data.metrics.structure_preservation} delay={0.12} />
                <MetricBar metric={data.metrics.image_quality}          delay={0.19} />
              </div>

              {/* Detected elements */}
              {data.details.detected_elements?.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[10px] font-semibold text-white/50 uppercase tracking-wider">Detected</p>
                  <div className="flex flex-wrap gap-1">
                    {data.details.detected_elements.map((el, i) => (
                      <span key={i} className="text-[10px] px-1.5 py-0.5 rounded-md bg-white/6 text-white/60 border border-white/8">
                        {el}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Sub-scores */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                {([
                  ["Sharpness",      data.details.sharpness],
                  ["Color Natural.", data.details.color_naturalness],
                  ["Contrast",       data.details.contrast],
                  ["Green Coverage", parseFloat(data.details.green_coverage)],
                ] as [string, number][]).map(([label, val]) => (
                  <div key={label} className="flex justify-between">
                    <span className="text-[10px] text-white/35">{label}</span>
                    <span className="text-[10px] font-mono text-white/60">{val.toFixed(1)}%</span>
                  </div>
                ))}
              </div>

              {/* Formula */}
              <div className="flex items-start gap-1.5 rounded-lg bg-white/4 px-2.5 py-2 border border-white/6">
                <Info className="h-3 w-3 text-white/30 mt-0.5 shrink-0" />
                <p className="text-[10px] text-white/40 font-mono leading-relaxed">{data.formula}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}