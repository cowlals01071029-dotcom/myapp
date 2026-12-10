import { Camera, ClipboardPaste, Menu, Sparkles, ArrowRight } from 'lucide-react';
import type { PresetItem, WritingAnalysis } from '../types/scanlab';

interface HomeScreenProps {
  presets: PresetItem[];
  activePresetId: string | null;
  draftText: string;
  analysis: WritingAnalysis;
  isAnalyzing: boolean;
  onSelectPreset: (preset: PresetItem) => void;
  onChangeDraftText: (text: string) => void;
  onOpenInputModal: (initialTab?: 'paste' | 'camera' | 'upload') => void;
  onOpenDrawer: () => void;
  onStartGazeAnalysis: () => void;
}

const CORE_PRINCIPLES = [
  {
    num: '01',
    title: 'F-패턴 배치',
    desc: '상단·좌측 시선 고정',
  },
  {
    num: '02',
    title: '두괄식 제목',
    desc: '핵심 결론 먼저 제시',
  },
  {
    num: '03',
    title: '마이크로카피',
    desc: '불안 해소 안내 문구',
  },
  {
    num: '04',
    title: '행동 유도 CTA',
    desc: '명확한 단일 행동 버튼',
  },
];

export function HomeScreen({
  presets,
  activePresetId,
  draftText,
  analysis,
  isAnalyzing,
  onSelectPreset,
  onChangeDraftText,
  onOpenInputModal,
  onOpenDrawer,
  onStartGazeAnalysis,
}: HomeScreenProps) {
  const reachDelta = Math.max(0, analysis.readProbAfter - analysis.readProbBefore);

  return (
    <div className="flex flex-col min-h-full bg-white">
      {/* Top App Bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between h-[54px] px-4 bg-white/95 backdrop-blur-sm border-b border-[#EAEAEA]">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="메뉴 및 기록 열기"
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[#111111] hover:bg-[#F4F4F4] active:scale-95 transition-all"
          >
            <Menu className="w-5 h-5" strokeWidth={1.9} />
          </button>
          <span className="font-display font-extrabold text-[17px] tracking-[-0.03em] text-[#111111] whitespace-nowrap">
            SCAN LAB
          </span>
        </div>

        <button
          type="button"
          onClick={() => onOpenInputModal('paste')}
          className="min-h-[38px] px-3.5 rounded-full bg-[#111111] text-white text-[12px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:bg-[#262626] active:scale-[0.98] transition-all"
        >
          <ClipboardPaste className="w-3.5 h-3.5" strokeWidth={2} />
          <span>초안 붙여넣기</span>
        </button>
      </header>

      {/* Scrollable Content */}
      <div className="flex-1 px-4 pt-3.5 pb-6 space-y-3.5">
        {/* Sample Presets Segmented Tabs */}
        <div
          role="tablist"
          aria-label="콘텐츠 샘플 프리셋"
          className="grid grid-cols-3 gap-1.5 p-1 bg-[#F2F2F2] rounded-xl border border-[#E6E6E6]"
        >
          {presets.slice(0, 3).map((preset, index) => {
            const isActive = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                role="tab"
                aria-selected={isActive}
                type="button"
                onClick={() => onSelectPreset(preset)}
                className={`min-h-[38px] px-2 rounded-lg text-[12.5px] font-semibold transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-[#111111] text-white shadow-xs'
                    : 'text-[#6E6E6E] hover:text-[#111111] hover:bg-white/60'
                }`}
              >
                {preset.label || `샘플 ${index + 1}`}
              </button>
            );
          })}
        </div>

        {/* Current Draft Input Card */}
        <section className="rounded-2xl border border-[#E5E5E5] bg-white p-3.5">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#F0F0F0]">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#111111]">
              <span>현재 초안</span>
              <span aria-hidden="true" className="text-[#9E9E9E]">
                ·
              </span>
              <span className="text-[#6E6E6E] font-medium">{analysis.languageLabel}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenInputModal('camera')}
                title="사진 촬영 또는 이미지에서 텍스트 추출"
                className="min-h-[28px] px-2 rounded-md border border-[#E2E2E2] bg-[#F7F7F7] hover:bg-[#EFEFEF] text-[11px] font-medium text-[#111111] flex items-center gap-1 whitespace-nowrap transition-colors"
              >
                <Camera className="w-3 h-3" strokeWidth={2} />
                <span>사진 OCR</span>
              </button>
              <span className="font-mono-num text-[12px] font-semibold text-[#6E6E6E] whitespace-nowrap">
                {draftText.trim().length}자
              </span>
            </div>
          </div>

          <textarea
            value={draftText}
            onChange={(e) => onChangeDraftText(e.target.value)}
            rows={4}
            placeholder="분석할 모바일 공지, 안내문, 상세페이지 카피를 입력하거나 상단 '초안 붙여넣기'로 사진/텍스트를 불러오세요."
            className="w-full mt-2.5 bg-transparent text-[13.5px] leading-[1.62] text-[#1D1D1D] placeholder:text-[#9A9A9A] resize-none focus:outline-none scan-scroll"
          />
        </section>

        {/* Expected Read Probability Card */}
        <section className="rounded-2xl border border-[#E5E5E5] bg-[#F7F7F7] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-[#111111]">
              예상 완독 확률
            </span>
            <span className="px-2.5 py-1 rounded-md bg-[#111111] text-white font-mono-num text-[11px] font-semibold whitespace-nowrap">
              +{reachDelta}% 도달률
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between gap-4">
            <div className="flex items-baseline gap-2 font-mono-num">
              <span className="text-[28px] font-bold tracking-tight text-[#6E6E6E]">
                {analysis.readProbBefore}%
              </span>
              <ArrowRight className="w-4 h-4 text-[#111111] shrink-0 self-center" strokeWidth={2.2} />
              <span className="text-[32px] font-extrabold tracking-tight text-[#111111]">
                {analysis.readProbAfter}%
              </span>
            </div>

            {/* Mini Dot & Bar Visualization */}
            <div className="flex items-end gap-1.5 h-11 px-2.5 py-2 rounded-xl bg-white border border-[#E5E5E5]" aria-hidden="true">
              <div className="flex flex-col justify-end gap-0.5 h-full">
                <span className="w-2 h-2 rounded-[2px] bg-[#D4D4D4]" />
                <span className="w-2 h-2 rounded-[2px] bg-[#A3A3A3]" />
              </div>
              <div className="flex flex-col justify-end gap-0.5 h-full">
                <span className="w-2 h-2 rounded-[2px] bg-[#D4D4D4]" />
                <span className="w-2 h-2 rounded-[2px] bg-[#737373]" />
                <span className="w-2 h-2 rounded-[2px] bg-[#525252]" />
              </div>
              <div className="flex flex-col justify-end gap-0.5 h-full">
                <span className="w-2 h-2 rounded-[2px] bg-[#404040]" />
                <span className="w-2 h-2 rounded-[2px] bg-[#262626]" />
                <span className="w-2 h-2 rounded-[2px] bg-[#111111]" />
                <span className="w-2 h-2 rounded-[2px] bg-[#111111]" />
              </div>
              <div className="w-2.5 h-full rounded-[3px] bg-[#EFEFEF] flex items-end overflow-hidden">
                <div
                  className="w-full bg-[#111111] rounded-[3px] transition-all duration-300"
                  style={{ height: `${analysis.readProbAfter}%` }}
                />
              </div>
            </div>
          </div>

          <p className="mt-3 pt-2.5 border-t border-[#E6E6E6] text-[12px] leading-[1.5] text-[#6E6E6E]">
            {analysis.overviewInsight}
          </p>
        </section>

        {/* Core Writing Principles 2x2 Grid */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-[13px] font-bold text-[#111111]">핵심 작성 원칙</h2>
            <span className="text-[11px] text-[#6E6E6E] font-medium">모바일 스캔 4기준</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {CORE_PRINCIPLES.map((item) => (
              <div
                key={item.num}
                className="rounded-2xl border border-[#E5E5E5] bg-white p-3.5 flex flex-col justify-between min-h-[86px]"
              >
                <span className="font-mono-num text-[11px] font-bold text-[#6E6E6E]">
                  {item.num}
                </span>
                <div className="mt-2">
                  <div className="text-[13.5px] font-bold text-[#111111] leading-snug">
                    {item.title}
                  </div>
                  <div className="text-[11.5px] text-[#6E6E6E] mt-0.5 leading-snug">
                    {item.desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom Primary Pill Button */}
        <div className="pt-1">
          <button
            type="button"
            disabled={isAnalyzing || draftText.trim().length < 5}
            onClick={onStartGazeAnalysis}
            className="w-full min-h-[50px] rounded-full bg-[#111111] text-white text-[14px] font-semibold flex items-center justify-center gap-2 hover:bg-[#222222] active:scale-[0.99] disabled:opacity-50 transition-all shadow-sm"
          >
            {isAnalyzing ? (
              <>
                <Sparkles className="w-4 h-4 animate-spin" strokeWidth={2} />
                <span>시선 밀도 분석 중...</span>
              </>
            ) : (
              <>
                <span>시선 분석 시작하기</span>
                <ArrowRight className="w-4 h-4" strokeWidth={2} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
