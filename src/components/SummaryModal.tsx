import { useState } from 'react';
import { ArrowRight, Check, Copy, X } from 'lucide-react';
import type { RewriteTone, WritingAnalysis } from '../types/scanlab';

interface SummaryModalProps {
  isOpen: boolean;
  analysis: WritingAnalysis;
  activeTone: RewriteTone;
  onClose: () => void;
}

export function SummaryModal({
  isOpen,
  analysis,
  activeTone,
  onClose,
}: SummaryModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const variant = analysis.rewrites[activeTone];
  const appliedList = analysis.diagnostics.filter((d) => d.applied).map((d) => d.title);

  const summaryReport = [
    `[SCAN LAB 진단 요약]`,
    `• 완독 확률: ${analysis.readProbBefore}% → ${analysis.readProbAfter}% (+${Math.max(0, analysis.readProbAfter - analysis.readProbBefore)}%p)`,
    `• 스캔 점수: ${analysis.scanScoreBefore} → ${analysis.scanScoreAfter} (+${Math.max(0, analysis.scanScoreAfter - analysis.scanScoreBefore)}점)`,
    `• 예상 읽기 시간: ${analysis.readTimeBeforeSec}초 → ${analysis.readTimeAfterSec}초`,
    `• 적용된 기법: ${appliedList.join(', ') || '없음'}`,
    `• 추천 두괄식 제목: ${variant.headline.replace(/\n/g, ' ')}`,
  ].join('\n');

  async function handleCopyReport() {
    try {
      await navigator.clipboard.writeText(summaryReport);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="작성 진단 요약"
    >
      <div className="w-full max-w-[430px] bg-white rounded-t-3xl sm:rounded-3xl border border-[#E5E5E5] shadow-2xl overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#EAEAEA] flex items-center justify-between">
          <h2 className="text-[15.5px] font-bold text-[#111111]">진단 리포트 요약</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl hover:bg-[#F2F2F2]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-[#E5E5E5] bg-[#F7F7F7] p-2.5">
              <div className="text-[10.5px] text-[#6E6E6E]">완독률</div>
              <div className="mt-1 font-mono-num text-[13px] font-bold text-[#111111] flex items-center gap-1">
                <span>{analysis.readProbBefore}%</span>
                <ArrowRight className="w-3 h-3" />
                <span>{analysis.readProbAfter}%</span>
              </div>
            </div>
            <div className="rounded-xl border border-[#E5E5E5] bg-[#F7F7F7] p-2.5">
              <div className="text-[10.5px] text-[#6E6E6E]">스캔 점수</div>
              <div className="mt-1 font-mono-num text-[13px] font-bold text-[#111111] flex items-center gap-1">
                <span>{analysis.scanScoreBefore}</span>
                <ArrowRight className="w-3 h-3" />
                <span>{analysis.scanScoreAfter}</span>
              </div>
            </div>
            <div className="rounded-xl border border-[#E5E5E5] bg-[#F7F7F7] p-2.5">
              <div className="text-[10.5px] text-[#6E6E6E]">읽기 시간</div>
              <div className="mt-1 font-mono-num text-[13px] font-bold text-[#111111] flex items-center gap-1">
                <span>{analysis.readTimeBeforeSec}s</span>
                <ArrowRight className="w-3 h-3" />
                <span>{analysis.readTimeAfterSec}s</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5E5E5] bg-white p-3.5 text-[12.5px] leading-[1.6] text-[#111111] whitespace-pre-wrap">
            {summaryReport}
          </div>

          <button
            type="button"
            onClick={() => void handleCopyReport()}
            className="w-full min-h-[46px] rounded-full bg-[#111111] text-white text-[13.5px] font-semibold flex items-center justify-center gap-2 hover:bg-[#242424]"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? '요약 리포트 복사 완료' : '요약 리포트 복사'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
