import { ArrowLeft, ArrowRight, Check, Layers, Plus } from 'lucide-react';
import type { DiagnosticKey, WritingAnalysis } from '../types/scanlab';

interface DiagnosticsScreenProps {
  analysis: WritingAnalysis;
  onBack: () => void;
  onToggleDiagnostic: (key: DiagnosticKey) => void;
  onOpenSummary: () => void;
}

export function DiagnosticsScreen({
  analysis,
  onBack,
  onToggleDiagnostic,
  onOpenSummary,
}: DiagnosticsScreenProps) {
  const timeSavedPct =
    analysis.readTimeBeforeSec > 0
      ? Math.max(
          0,
          Math.round(
            ((analysis.readTimeBeforeSec - analysis.readTimeAfterSec) /
              analysis.readTimeBeforeSec) *
              100
          )
        )
      : 0;
  const scoreDelta = Math.max(0, analysis.scanScoreAfter - analysis.scanScoreBefore);

  return (
    <div className="flex flex-col min-h-full bg-white">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between h-[54px] px-4 bg-white/95 backdrop-blur-sm border-b border-[#EAEAEA]">
        <div className="flex items-center gap-1 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="스캔 구조 재작성으로 돌아가기"
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[#111111] hover:bg-[#F4F4F4] active:scale-95 transition-all"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={1.9} />
          </button>
          <h1 className="text-[15.5px] font-bold tracking-tight text-[#111111] truncate">
            작성 진단 &amp; 가이드
          </h1>
        </div>

        <button
          type="button"
          onClick={onOpenSummary}
          className="min-h-[36px] px-3 rounded-lg bg-[#F4F4F4] hover:bg-[#EAEAEA] text-[12.5px] font-semibold text-[#111111] whitespace-nowrap shrink-0 transition-colors"
        >
          요약
        </button>
      </header>

      <div className="flex-1 px-4 pt-4 pb-6 space-y-3.5">
        {/* Top 2-Column Metric Cards */}
        <div className="grid grid-cols-2 gap-2.5">
          <section className="rounded-2xl border border-[#E5E5E5] bg-[#F7F7F7] p-3.5 flex flex-col justify-between">
            <span className="text-[11.5px] font-semibold text-[#6E6E6E]">
              예상 읽기 시간
            </span>
            <div className="mt-2 flex items-center gap-1.5 font-mono-num">
              <span className="text-[15px] font-bold text-[#6E6E6E]">
                {analysis.readTimeBeforeSec}초
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-[#111111] shrink-0" strokeWidth={2.2} />
              <span className="text-[19px] font-extrabold text-[#111111]">
                {analysis.readTimeAfterSec}초
              </span>
            </div>
            <span className="mt-1.5 font-mono-num text-[11.5px] font-bold text-[#111111]">
              {timeSavedPct}% 단축
            </span>
          </section>

          <section className="rounded-2xl border border-[#E5E5E5] bg-[#F7F7F7] p-3.5 flex flex-col justify-between">
            <span className="text-[11.5px] font-semibold text-[#6E6E6E]">
              스캔 점수
            </span>
            <div className="mt-2 flex items-center gap-1.5 font-mono-num">
              <span className="text-[15px] font-bold text-[#6E6E6E]">
                {analysis.scanScoreBefore}
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-[#111111] shrink-0" strokeWidth={2.2} />
              <span className="text-[19px] font-extrabold text-[#111111]">
                {analysis.scanScoreAfter}
              </span>
            </div>
            <span className="mt-1.5 font-mono-num text-[11.5px] font-bold text-[#111111]">
              +{scoreDelta}점 상승
            </span>
          </section>
        </div>

        {/* Visual Anchor Card with Monochrome Dot Pattern */}
        <section className="rounded-2xl border border-[#E5E5E5] bg-white p-4 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#6E6E6E]">
              <Layers className="w-3.5 h-3.5 text-[#111111]" strokeWidth={2} />
              <span>시각적 앵커 구조</span>
            </div>
            <h2 className="mt-1 text-[14.5px] font-bold text-[#111111]">
              시각적 앵커: 4개 스캔 블록
            </h2>
            <p className="mt-1 text-[12px] leading-[1.48] text-[#6E6E6E]">
              두괄식 제목, 3단 불릿, 안심 마이크로카피, 단일 CTA로 시선 멈춤 지점을 확보했습니다.
            </p>
          </div>

          <div
            aria-hidden="true"
            className="w-20 h-20 rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] dot-matrix-bg shrink-0 flex items-center justify-center p-2"
          >
            <div className="w-full h-full flex flex-col justify-between">
              <span className="h-2 w-12 rounded-xs bg-[#111111]" />
              <span className="h-1.5 w-9 rounded-xs bg-[#525252]" />
              <span className="h-1.5 w-10 rounded-xs bg-[#737373]" />
              <span className="h-2.5 w-14 rounded-full bg-[#111111]" />
            </div>
          </div>
        </section>

        {/* Applied Writing Techniques List */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-[13.5px] font-bold text-[#111111]">
              적용된 라이팅 기법
            </h2>
            <span className="font-mono-num text-[11.5px] font-semibold text-[#6E6E6E]">
              {analysis.diagnostics.filter((d) => d.applied).length}/
              {analysis.diagnostics.length} 적용
            </span>
          </div>

          <div className="space-y-2">
            {analysis.diagnostics.map((item) => (
              <div
                key={item.key}
                className="rounded-2xl border border-[#E5E5E5] bg-white p-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[13.5px] font-bold text-[#111111]">
                      {item.title}
                    </span>
                    <span className="font-mono-num text-[11px] font-semibold text-[#6E6E6E]">
                      +{item.impactPoints}점
                    </span>
                  </div>
                  <p className="mt-0.5 text-[12px] leading-[1.45] text-[#6E6E6E]">
                    {item.applied ? item.description : item.tipText}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleDiagnostic(item.key)}
                  className={`min-h-[36px] px-3 rounded-full text-[12px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                    item.applied
                      ? 'bg-[#111111] text-white hover:bg-[#2a2a2a]'
                      : 'bg-white text-[#111111] border border-[#111111] hover:bg-[#F5F5F5]'
                  }`}
                >
                  {item.applied ? (
                    <>
                      <span>적용됨</span>
                      <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                    </>
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5" strokeWidth={2.3} />
                      <span>팁 적용</span>
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
