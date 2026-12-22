import type { AttemptRecord } from "@/lib/tryout/runtime";
import type { SafeZonePrediction } from "@/lib/tryout/predictor";

export type SubTopicRow = {
  category: string;
  subTopic: string;
  total: number;
  earnedScore: number;
  maxScore: number;
  accuracyPct: number;
};

export type TryoutPdfParams = {
  attempt: AttemptRecord;
  pkgTitle: string;
  certNo: string;
  formattedDate: string;
  durationFormatted: string;
  isSkb: boolean;
  questionCount: number;
  skbScore: number;
  maxPossibleScore: number;
  skbScale100: string;
  skbWeight60: string;
  prediction: SafeZonePrediction;
  subTopicRadar: SubTopicRow[];
};

export function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export const PORTAL_DOT_LOGO_SVG = `
<svg width="30" height="30" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <circle cx="5" cy="5" r="3" fill="#475569"/>
  <circle cx="14" cy="5" r="3" fill="#475569"/>
  <circle cx="23" cy="5" r="3" fill="#475569"/>
  <circle cx="5" cy="14" r="3" fill="#475569"/>
  <circle cx="14" cy="14" r="3" fill="#475569"/>
  <circle cx="23" cy="14" r="3" fill="#475569"/>
  <circle cx="5" cy="23" r="3" fill="#DC2626"/>
  <circle cx="14" cy="23" r="3" fill="#DC2626"/>
  <circle cx="23" cy="23" r="3" fill="#475569"/>
</svg>`;

export const CEREMONIAL_BG_PATTERN_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 36 36"><path d="M18 0 L36 18 L18 36 L0 18 Z" fill="none" stroke="#94A3B8" stroke-width="0.6" opacity="0.16"/><circle cx="18" cy="18" r="5" fill="none" stroke="#C59B43" stroke-width="0.5" opacity="0.14"/></svg>`,
);

export function buildVerificationSealSvg(size = 78): string {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="50" cy="50" r="46" stroke="#C59B43" stroke-width="2" stroke-dasharray="3 2.5"/>
      <circle cx="50" cy="50" r="40" fill="#FFFDF7" stroke="#C59B43" stroke-width="1.5"/>
      <circle cx="50" cy="50" r="32" stroke="#DC2626" stroke-width="0.9" opacity="0.45"/>
      <text x="50" y="38" text-anchor="middle" font-family="sans-serif" font-size="8.5" font-weight="800" fill="#9A6B16" letter-spacing="1.4">PORTAL CPNS</text>
      <text x="50" y="53" text-anchor="middle" font-family="Georgia,serif" font-size="13" font-weight="700" fill="#DC2626">CAT 2026</text>
      <line x1="28" y1="59" x2="72" y2="59" stroke="#C59B43" stroke-width="1"/>
      <text x="50" y="70" text-anchor="middle" font-family="monospace" font-size="7.2" font-weight="700" fill="#475569" letter-spacing="0.8">VERIFIED</text>
    </svg>`;
}
