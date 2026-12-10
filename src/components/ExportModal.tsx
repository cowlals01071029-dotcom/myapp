import { useState } from 'react';
import { Check, Copy, Download, FileText, X } from 'lucide-react';
import type { RewriteTone, WritingAnalysis } from '../types/scanlab';

interface ExportModalProps {
  isOpen: boolean;
  analysis: WritingAnalysis;
  activeTone: RewriteTone;
  onClose: () => void;
  onCopySuccess: () => void;
}

export function ExportModal({
  isOpen,
  analysis,
  activeTone,
  onClose,
  onCopySuccess,
}: ExportModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const variant = analysis.rewrites[activeTone];
  const formattedText = [
    `[두괄식 핵심 제목]\n${variant.headline}`,
    `\n[스캔 포인트]\n${variant.bullets.map((b, i) => `${i + 1}. ${b.text}`).join('\n')}`,
    `\n[안심 마이크로카피]\n${variant.microcopy}`,
    `\n[추천 CTA]\n${variant.ctaLabel}`,
    `\n—\n예상 완독률: ${analysis.readProbBefore}% → ${variant.readProbabilityAfter}% | 스캔 점수: ${analysis.scanScoreBefore} → ${analysis.scanScoreAfter}`,
  ].join('\n');

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(formattedText);
      setCopied(true);
      onCopySuccess();
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  function handleDownload(ext: 'txt' | 'md') {
    const blob = new Blob([formattedText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scan-lab-${activeTone}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="복사 및 내보내기"
    >
      <div className="w-full max-w-[430px] bg-white rounded-t-3xl sm:rounded-3xl border border-[#E5E5E5] shadow-2xl overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#EAEAEA] flex items-center justify-between">
          <div>
            <h2 className="text-[15.5px] font-bold text-[#111111]">
              복사 및 내보내기
            </h2>
            <p className="text-[11.5px] text-[#6E6E6E]">
              {variant.toneLabel} 톤 · 완독률 {variant.readProbabilityAfter}%
            </p>
          </div>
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
          <pre className="rounded-2xl border border-[#E5E5E5] bg-[#F7F7F7] p-3.5 text-[12.5px] leading-[1.6] text-[#111111] whitespace-pre-wrap font-sans max-h-60 overflow-y-auto scan-scroll">
            {formattedText}
          </pre>

          <button
            type="button"
            onClick={() => void handleCopy()}
            className="w-full min-h-[46px] rounded-full bg-[#111111] text-white text-[13.5px] font-semibold flex items-center justify-center gap-2 hover:bg-[#242424]"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? '클립보드에 복사 완료' : '전체 카피 클립보드 복사'}</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleDownload('txt')}
              className="min-h-[44px] rounded-full border border-[#DCDCDC] bg-white hover:bg-[#F5F5F5] text-[12.5px] font-semibold text-[#111111] flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>TXT 저장</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownload('md')}
              className="min-h-[44px] rounded-full border border-[#DCDCDC] bg-white hover:bg-[#F5F5F5] text-[12.5px] font-semibold text-[#111111] flex items-center justify-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Markdown 저장</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
