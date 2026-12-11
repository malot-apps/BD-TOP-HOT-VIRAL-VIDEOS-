import React from 'react';
import { ShieldCheck, ExternalLink } from 'lucide-react';
import type { BloggerThemeSettings } from '../types';

interface AgeGateModalProps {
  open: boolean;
  settings: BloggerThemeSettings;
  onConfirm: () => void;
}

export const AgeGateModal: React.FC<AgeGateModalProps> = ({ open, settings, onConfirm }) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="age-gate-heading"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050407]/95 p-4 backdrop-blur-xl"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#D4AF37]/30 bg-gradient-to-b from-[#1A0910] via-[#0D0B10] to-[#070709] p-8 text-center text-[#FAF6F2] shadow-[0_32px_80px_-20px_rgba(0,0,0,0.95)]">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-[#D4AF37]/45 bg-[#3B0A16]/60 font-display text-xl font-bold text-[#E5C158] shadow-[0_0_24px_rgba(190,18,60,0.45)]">
          18+
        </div>

        <h2 id="age-gate-heading" className="font-display text-3xl font-bold tracking-tight text-[#FAF6F2]">
          {settings.ageGateTitle}
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-[#CFC4C9]">
          {settings.ageGateMessage}
        </p>

        <div className="mt-7 space-y-3">
          <button
            type="button"
            onClick={onConfirm}
            style={{ backgroundColor: settings.accentColor }}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/40 px-5 py-3 text-sm font-semibold text-white shadow-[0_12px_30px_-8px_rgba(190,18,60,0.65)] transition-all hover:brightness-110 active:scale-[0.99]"
          >
            <ShieldCheck className="h-4 w-4 text-[#E5C158]" />
            <span>I am 18 or Older — Enter</span>
          </button>

          <a
            href={settings.ageGateExitUrl || 'https://www.google.com'}
            rel="noopener noreferrer"
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-5 py-2.5 text-xs font-medium text-[#A69EA4] transition-colors hover:border-white/25 hover:text-white"
          >
            <span>Leave Site</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <p className="mt-5 font-mono text-[11px] text-[#8E8389]">
          Curated 18+ Private Cinema Experience
        </p>
      </div>
    </div>
  );
};
