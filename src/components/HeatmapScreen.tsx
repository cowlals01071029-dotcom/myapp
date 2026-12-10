import { useState } from 'react';
import { AlertTriangle, ArrowLeft, ArrowRight, Eye } from 'lucide-react';
import type { WritingAnalysis } from '../types/scanlab';

interface HeatmapScreenProps {
  analysis: WritingAnalysis;
  heatmapEnabled: boolean;
  onToggleHeatmap: () => void;
  onBack: () => void;
  onGoRewrite: () => void;
}

export function HeatmapScreen({
  analysis,
  heatmapEnabled,
  onToggleHeatmap,
  onBack,
  onGoRewrite,
}: HeatmapScreenProps) {
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(
    analysis.gazeItems[0]?.id ?? null
  );

  return (
    <div className="flex flex-col min-h-full bg-white">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between h-[54px] px-4 bg-white/95 backdrop-blur-sm border-b border-[#EAEAEA]">
        <div className="flex items-center gap-1 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="홈으로 돌아가기"
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[#111111] hover:bg-[#F4F4F4] active:scale-95 transition-all"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={1.9} />
          </button>
          <h1 className="text-[15.5px] font-bold tracking-tight text-[#111111] truncate">
            시선 히트맵 &amp; 완독률
          </h1>
        </div>

        {/* Heatmap ON/OFF Black Toggle Switch */}
        <button
          type="button"
          role="switch"
          aria-checked={heatmapEnabled}
          onClick={onToggleHeatmap}
          className={`min-h-[34px] px-3 rounded-full text-[11.5px] font-semibold flex items-center gap-2 transition-all whitespace-nowrap shrink-0 border ${
            heatmapEnabled
              ? 'bg-[#111111] text-white border-[#111111]'
              : 'bg-[#F4F4F4] text-[#6E6E6E] border-[#E0E0E0]'
          }`}
        >
          <span>히트맵 : {heatmapEnabled ? 'ON' : 'OFF'}</span>
          <span
            className={`w-6 h-3.5 rounded-full p-0.5 flex items-center transition-colors ${
              heatmapEnabled ? 'bg-white/25 justify-end' : 'bg-[#D4D4D4] justify-start'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-white block" />
          </span>
        </button>
      </header>

      <div className="flex-1 px-4 pt-4 pb-6 space-y-3.5">
        {/* F-Pattern Gaze Density Header */}
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-1.5">
            <Eye className="w-4 h-4 text-[#111111]" strokeWidth={2} />
            <span className="text-[13.5px] font-bold text-[#111111]">
              F-패턴 시선 밀도
            </span>
          </div>
          <span className="font-mono-num text-[13px] font-bold text-[#111111]">
            스캔 점수 {analysis.scanScoreBefore}/100
          </span>
        </div>

        {/* Heatmap Legend Bar */}
        {heatmapEnabled && (
          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#F7F7F7] border border-[#E8E8E8] text-[11px] text-[#6E6E6E]">
            <span>시선 집중도 (좌상단 → 우하단 감쇠)</span>
            <div className="flex items-center gap-1.5 font-mono-num">
              <span>높음</span>
              <span className="w-3 h-3 rounded-[3px] bg-[#111111]" />
              <span className="w-3 h-3 rounded-[3px] bg-[#555555]" />
              <span className="w-3 h-3 rounded-[3px] bg-[#A3A3A3]" />
              <span className="w-3 h-3 rounded-[3px] bg-[#E5E5E5]" />
              <span>이탈</span>
            </div>
          </div>
        )}

        {/* Paragraph / Sentence Blocks with Probability Badges & F-Pattern Overlay */}
        <div className="space-y-2.5">
          {analysis.gazeItems.map((item, idx) => {
            const isSelected = selectedBlockId === item.id;
            const highAttention = item.readProbability >= 70;
            const midAttention = item.readProbability >= 35 && item.readProbability < 70;

            // Monochrome F-pattern overlay shading based on position & probability
            const overlayOpacity = heatmapEnabled
              ? Math.max(0.03, Math.min(0.16, item.readProbability / 520))
              : 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedBlockId(isSelected ? null : item.id)}
                className={`w-full text-left relative overflow-hidden rounded-2xl border transition-all p-3.5 ${
                  isSelected
                    ? 'border-[#111111] bg-white'
                    : 'border-[#E5E5E5] bg-white hover:border-[#BDBDBD]'
                }`}
              >
                {/* F-Pattern Monochrome Heatmap Overlay */}
                {heatmapEnabled && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 transition-opacity duration-200"
                    style={{
                      background:
                        idx === 0
                          ? `linear-gradient(90deg, rgba(17,17,17,${overlayOpacity + 0.08}) 0%, rgba(17,17,17,${overlayOpacity}) 68%, transparent 100%)`
                          : idx === 1
                            ? `linear-gradient(90deg, rgba(17,17,17,${overlayOpacity + 0.04}) 0%, rgba(17,17,17,0.02) 52%, transparent 100%)`
                            : `linear-gradient(90deg, rgba(17,17,17,${overlayOpacity}) 0%, transparent 38%)`,
                    }}
                  />
                )}

                {/* F-pattern subtle dot matrix on high-density top-left zones */}
                {heatmapEnabled && idx < 2 && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 left-0 bottom-0 w-24 dot-matrix-soft opacity-60"
                  />
                )}

                <div className="relative z-10 flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono-num text-[10.5px] font-bold text-[#6E6E6E]">
                        구간 {String(item.orderIndex).padStart(2, '0')}
                      </span>
                      {heatmapEnabled && item.isDropOffZone && (
                        <span className="text-[10.5px] font-medium text-[#6E6E6E]">
                          · 시선 이탈 구간
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-[13px] leading-[1.58] ${
                        heatmapEnabled && item.readProbability < 25
                          ? 'text-[#6E6E6E]'
                          : 'text-[#111111] font-medium'
                      }`}
                    >
                      {item.text}
                    </p>
                  </div>

                  {/* Probability Badge */}
                  <div className="shrink-0 flex flex-col items-end gap-1.5">
                    <span
                      className={`px-2.5 py-1 rounded-md font-mono-num text-[12px] font-bold whitespace-nowrap ${
                        highAttention
                          ? 'bg-[#111111] text-white'
                          : midAttention
                            ? 'bg-[#E5E5E5] text-[#111111]'
                            : 'bg-[#F5F5F5] text-[#6E6E6E] border border-[#E2E2E2]'
                      }`}
                    >
                      {item.readProbability}%
                    </span>

                    {heatmapEnabled && (
                      <div className="w-11 h-1 rounded-full bg-[#EFEFEF] overflow-hidden">
                        <div
                          className="h-full bg-[#111111] rounded-full"
                          style={{ width: `${item.readProbability}%` }}
                        />
                      </div>
                    )}
                  </div>
                </div>

                {isSelected && (
                  <div className="relative z-10 mt-2.5 pt-2 border-t border-[#EBEBEB] text-[11.5px] text-[#555555]">
                    {item.reason}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Bottom Warning Card */}
        <section className="rounded-2xl border border-[#D4D4D4] bg-[#F7F7F7] p-3.5 flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-[#111111] text-white flex items-center justify-center shrink-0 mt-0.5">
            <AlertTriangle className="w-4 h-4" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <h2 className="text-[13px] font-bold text-[#111111]">
              {analysis.dropOffWarningTitle}
            </h2>
            <p className="mt-0.5 text-[12px] leading-[1.5] text-[#6E6E6E]">
              {analysis.dropOffWarningDetail}
            </p>
          </div>
        </section>

        {/* Bottom Black Button */}
        <div className="pt-1">
          <button
            type="button"
            onClick={onGoRewrite}
            className="w-full min-h-[50px] rounded-full bg-[#111111] text-white text-[14px] font-semibold flex items-center justify-center gap-2 hover:bg-[#222222] active:scale-[0.99] transition-all shadow-sm"
          >
            <span>스캔 구조로 재작성</span>
            <ArrowRight className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>
      </div>
    </div>
  );
}
