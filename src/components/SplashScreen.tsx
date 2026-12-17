import React, { useEffect } from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';
import { getDepthOptions } from '../simulation/annotations';
import { getUiStrings } from '../simulation/i18n';
import type { ExplanationDepth, Language, VisualAesthetic } from '../simulation/types';

interface SplashScreenProps {
  lang: Language;
  depth: ExplanationDepth;
  aesthetic: VisualAesthetic;
  onChangeLang: (next: Language) => void;
  onChangeDepth: (next: ExplanationDepth) => void;
  onChangeAesthetic: (next: VisualAesthetic) => void;
  onOpenReadme: () => void;
  onEnter: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  lang,
  depth,
  aesthetic,
  onChangeLang,
  onChangeDepth,
  onChangeAesthetic,
  onOpenReadme,
  onEnter,
}) => {
  const ui = getUiStrings(lang);
  const s = ui.splash;
  const depthOptions = getDepthOptions(lang);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onEnter();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onEnter]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="splash-title"
      data-testid="splash-screen"
      onWheel={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      className="fixed inset-0 z-40 flex items-center justify-center overflow-hidden bg-[#0a0c0f]/78 px-4 py-4 sm:p-6"
    >
      <div className="w-full max-w-[820px] max-h-[calc(100dvh-32px)] flex flex-col overflow-hidden bg-[#101215]/95 border border-[#ede8df]/16 rounded-md text-[#ede8df]">
        {/* Sticky Top Editorial Meta Line + EN/ES Switcher */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 px-6 pt-5 pb-3.5 sm:px-9 sm:pt-6 border-b border-[#ede8df]/10">
          <p className="text-[11px] font-mono-tabular text-[#a9a296] tracking-[0.02em]">
            {s.kicker}
          </p>

          <div className="flex items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label={ui.topBar.aestheticSketch}
              data-testid="splash-aesthetic-switcher"
              className="inline-flex items-center border border-[#ede8df]/14 rounded p-0.5 bg-[#0c0e11]/80 shrink-0"
            >
              <button
                type="button"
                onClick={() => onChangeAesthetic('sketch')}
                aria-pressed={aesthetic === 'sketch'}
                className={`px-2 py-1 text-[11px] font-mono-tabular font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  aesthetic === 'sketch'
                    ? 'bg-[#c8924a]/26 text-[#f5dab0]'
                    : 'text-[#a39d92] hover:text-[#f2ece1]'
                }`}
              >
                {ui.topBar.aestheticSketch}
              </button>
              <button
                type="button"
                onClick={() => onChangeAesthetic('volcanic')}
                aria-pressed={aesthetic === 'volcanic'}
                className={`px-2 py-1 text-[11px] font-mono-tabular font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  aesthetic === 'volcanic'
                    ? 'bg-[#c8924a]/26 text-[#f5dab0]'
                    : 'text-[#a39d92] hover:text-[#f2ece1]'
                }`}
              >
                {ui.topBar.aestheticVolcanic}
              </button>
            </div>

            <div
              role="group"
              aria-label={ui.topBar.languageLabel}
              data-testid="splash-language-switcher"
              className="inline-flex items-center border border-[#ede8df]/14 rounded p-0.5 bg-[#0c0e11]/80 shrink-0"
            >
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                aria-pressed={lang === 'en'}
                className={`px-2.5 py-1 text-[11px] font-mono-tabular font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  lang === 'en'
                    ? 'bg-[#c8924a]/26 text-[#f5dab0]'
                    : 'text-[#a39d92] hover:text-[#f2ece1]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('es')}
                aria-pressed={lang === 'es'}
                className={`px-2.5 py-1 text-[11px] font-mono-tabular font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  lang === 'es'
                    ? 'bg-[#c8924a]/26 text-[#f5dab0]'
                    : 'text-[#a39d92] hover:text-[#f2ece1]'
                }`}
              >
                Español
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Middle Editorial Body */}
        <div
          data-testid="splash-scroll-body"
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y sim-scroll px-6 py-4 sm:px-9 sm:py-5"
        >
          {/* Hero Title, Opening Question & Narrative */}
          <div>
            <h1
              id="splash-title"
              className="font-display text-4xl sm:text-[44px] leading-[1.04] font-medium tracking-[0.015em] text-[#f5efe4] [text-wrap:balance]"
            >
              {s.title}
            </h1>
            <p className="mt-1.5 font-display italic text-xl sm:text-[23px] leading-snug text-[#e2b36f] [text-wrap:balance]">
              {s.subtitle}
            </p>

            <p className="mt-3.5 text-sm sm:text-[14.5px] leading-relaxed text-[#f1ebe0] max-w-[68ch]">
              {s.storyLead}
            </p>
            <p className="mt-2 text-xs sm:text-[13px] leading-relaxed text-[#c6bfb2] max-w-[72ch]">
              {s.storyBody}
            </p>
          </div>

          {/* 3-Column Visual Exploration Guide (Zero Nested Boxes — Clean Hairline Hierarchy) */}
          <div className="mt-5 pt-4 border-t border-[#ede8df]/12">
            <h2 className="text-xs font-medium tracking-[0.06em] text-[#dfd7c9]">
              {s.guideHeading}
            </h2>
            <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
              {s.guides.map((item) => (
                <div key={item.number} className="min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[11px] font-mono-tabular text-[#d6a25e] shrink-0">
                      {item.number}.
                    </span>
                    <h3 className="text-[13px] font-semibold leading-snug text-[#f2ece1]">
                      {item.title}
                    </h3>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#b2aba0]">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Epistemic Grounding Note */}
          <p className="mt-4 pt-3.5 border-t border-[#ede8df]/10 text-[11.5px] leading-relaxed text-[#9f998e]">
            {s.epistemicNote}
          </p>
        </div>

        {/* Sticky Bottom Action Row: Depth Choice + Single Dominant CTA + Academic Credits & README */}
        <div className="shrink-0 px-6 py-3.5 sm:px-9 sm:py-4 border-t border-[#ede8df]/12 bg-[#0e1013]/85">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] text-[#a39d92]">{s.depthPrompt}</span>
              <div
                role="group"
                aria-label={ui.annotationsPanel.depthAria}
                className="inline-flex items-center border border-[#ede8df]/14 rounded p-0.5 bg-[#0c0e11]/70 w-fit"
              >
                {depthOptions.map((opt) => {
                  const selected = depth === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeDepth(opt.id)}
                      aria-pressed={selected}
                      title={opt.description}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                        selected
                          ? 'bg-[#c8924a]/26 text-[#f5dab0]'
                          : 'text-[#a39d92] hover:text-[#f2ece1]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={onEnter}
              data-testid="splash-enter-btn"
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 min-h-[42px] bg-[#d39c54] hover:bg-[#dfa962] text-[#101215] text-sm font-semibold rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5dab0]"
            >
              <span>{s.enterCta}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <p className="mt-2.5 text-[10.5px] font-mono-tabular text-[#8b857a] text-center sm:text-left">
            {s.shortcutsHint}
          </p>

          {/* Always-Visible Academic Credits & Direct README Access */}
          <div
            data-testid="splash-credits-bar"
            className="mt-2.5 pt-2.5 border-t border-[#ede8df]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
          >
            <p className="text-[11px] leading-snug text-[#b2aba0]">
              {ui.credits.line}
            </p>
            <button
              type="button"
              onClick={onOpenReadme}
              data-testid="btn-splash-readme"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium border border-[#ede8df]/18 hover:border-[#ede8df]/34 bg-[#181b20]/75 hover:bg-[#1e2228] text-[#e6dccb] rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#d6a25e]" aria-hidden="true" />
              <span>{ui.credits.openReadme}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
