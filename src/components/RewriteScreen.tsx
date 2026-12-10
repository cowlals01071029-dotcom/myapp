import { ArrowLeft, ArrowRight, Check, Copy, Download, ShieldCheck } from 'lucide-react';
import type { RewriteTone, WritingAnalysis } from '../types/scanlab';

interface RewriteScreenProps {
  analysis: WritingAnalysis;
  activeTone: RewriteTone;
  copiedRecently: boolean;
  onChangeTone: (tone: RewriteTone) => void;
  onBack: () => void;
  onGoGuide: () => void;
  onOpenExport: () => void;
}

const TONE_TABS: { key: RewriteTone; label: string }[] = [
  { key: 'concise', label: '간결하게' },
  { key: 'friendly', label: '친근하게' },
  { key: 'action', label: '행동 강조' },
];

export function RewriteScreen({
  analysis,
  activeTone,
  copiedRecently,
  onChangeTone,
  onBack,
  onGoGuide,
  onOpenExport,
}: RewriteScreenProps) {
  const variant = analysis.rewrites[activeTone];

  return (
    <div className="flex flex-col min-h-full bg-white">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between h-[54px] px-4 bg-white/95 backdrop-blur-sm border-b border-[#EAEAEA]">
        <div className="flex items-center gap-1 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="시선 히트맵으로 돌아가기"
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[#111111] hover:bg-[#F4F4F4] active:scale-95 transition-all"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={1.9} />
          </button>
          <h1 className="text-[15.5px] font-bold tracking-tight text-[#111111] truncate">
            스캔 구조 재작성
          </h1>
        </div>

        <span className="px-2.5 py-1 rounded-md bg-[#111111] text-white font-mono-num text-[11.5px] font-bold whitespace-nowrap shrink-0">
          완독률 {variant.readProbabilityAfter}%
        </span>
      </header>

      <div className="flex-1 px-4 pt-3.5 pb-6 space-y-3">
        {/* Tone Switcher Segmented Tabs */}
        <div
          role="tablist"
          aria-label="재작성 톤 전환"
          className="grid grid-cols-3 gap-1.5 p-1 bg-[#F2F2F2] rounded-xl border border-[#E6E6E6]"
        >
          {TONE_TABS.map((tab) => {
            const active = activeTone === tab.key;
            return (
              <button
                key={tab.key}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => onChangeTone(tab.key)}
                className={`min-h-[38px] px-2 rounded-lg text-[12.5px] font-semibold transition-all whitespace-nowrap ${
                  active
                    ? 'bg-[#111111] text-white shadow-xs'
                    : 'text-[#6E6E6E] hover:text-[#111111] hover:bg-white/60'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Front-loaded Headline Card */}
        <section className="rounded-2xl border border-[#111111] bg-white p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[11.5px] font-semibold text-[#6E6E6E]">
              두괄식 핵심 제목
            </span>
            <span className="px-2 py-0.5 rounded-md bg-[#111111] text-white font-mono-num text-[11.5px] font-bold whitespace-nowrap">
              {variant.headlineProb}%
            </span>
          </div>
          <h2 className="text-[16.5px] font-bold leading-[1.42] text-[#111111] whitespace-pre-line">
            {variant.headline}
          </h2>
        </section>

        {/* Scannable Bullet Point Cards */}
        <section className="space-y-2">
          {variant.bullets.map((bullet, idx) => (
            <div
              key={`${activeTone}-bullet-${idx}`}
              className="rounded-2xl border border-[#E5E5E5] bg-[#F7F7F7] px-3.5 py-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <span className="w-5 h-5 rounded-md bg-white border border-[#DCDCDC] text-[#111111] font-mono-num text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <p className="text-[13px] font-medium leading-[1.5] text-[#111111]">
                  {bullet.text}
                </p>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-white border border-[#E0E0E0] text-[#111111] font-mono-num text-[11.5px] font-bold shrink-0">
                {bullet.prob}%
              </span>
            </div>
          ))}
        </section>

        {/* Black Reassurance Microcopy Card */}
        <section className="rounded-2xl bg-[#111111] text-white p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#D4D4D4]">
              <ShieldCheck className="w-3.5 h-3.5 text-white" strokeWidth={2} />
              <span>안심 마이크로카피</span>
            </div>
            <span className="px-2 py-0.5 rounded-md bg-white/15 text-white font-mono-num text-[11.5px] font-bold">
              {variant.microcopyProb}%
            </span>
          </div>

          <p className="text-[13.5px] leading-[1.55] font-medium text-white">
            {variant.microcopy}
          </p>

          <div className="pt-2 border-t border-white/15 flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#A3A3A3]">권장 단일 CTA</span>
            <span className="px-3 py-1 rounded-full bg-white text-[#111111] text-[12px] font-bold whitespace-nowrap">
              {variant.ctaLabel}
            </span>
          </div>
        </section>

        {/* Link Card to Screen 4: Diagnostics & Guide */}
        <button
          type="button"
          onClick={onGoGuide}
          className="w-full min-h-[52px] rounded-2xl border border-[#E5E5E5] bg-white hover:bg-[#F7F7F7] px-4 py-3 flex items-center justify-between text-left transition-colors"
        >
          <div>
            <div className="text-[13px] font-bold text-[#111111]">
              작성 진단 및 가이드 보기
            </div>
            <div className="text-[11.5px] text-[#6E6E6E]">
              기법별 점수 기여도와 개선 팁 확인
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#111111] shrink-0" strokeWidth={2} />
        </button>

        {/* Bottom Copy & Export Black Button */}
        <div className="pt-1">
          <button
            type="button"
            onClick={onOpenExport}
            className="w-full min-h-[50px] rounded-full bg-[#111111] text-white text-[14px] font-semibold flex items-center justify-center gap-2 hover:bg-[#222222] active:scale-[0.99] transition-all shadow-sm"
          >
            {copiedRecently ? (
              <>
                <Check className="w-4 h-4" strokeWidth={2.2} />
                <span>클립보드에 복사되었습니다</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" strokeWidth={2} />
                <span>복사 및 내보내기</span>
                <Download className="w-3.5 h-3.5 opacity-80" strokeWidth={2} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
