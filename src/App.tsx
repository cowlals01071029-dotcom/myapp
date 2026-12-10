import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Database,
  Eye,
  FileText,
  Home,
  SlidersHorizontal,
} from 'lucide-react';
import { BottomTabBar } from './components/BottomTabBar';
import { DiagnosticsScreen } from './components/DiagnosticsScreen';
import { ExportModal } from './components/ExportModal';
import { HeatmapScreen } from './components/HeatmapScreen';
import { HomeScreen } from './components/HomeScreen';
import { InputCaptureModal } from './components/InputCaptureModal';
import { RewriteScreen } from './components/RewriteScreen';
import { StudioDrawer } from './components/StudioDrawer';
import { SummaryModal } from './components/SummaryModal';
import {
  fetchMediaAssets,
  fetchSupabasePresets,
  getLocalAnalyses,
  subscribeToAnalysisChanges,
  syncAnalysisToSupabase,
  updateDiagnosticsInSupabase,
} from './lib/supabase';
import {
  DEFAULT_PRESETS,
  analyzeDraftLocally,
  applyDiagnosticToggle,
} from './lib/writingEngine';
import type {
  DiagnosticKey,
  PresetItem,
  RewriteTone,
  ScreenTab,
  SupabaseSyncState,
  UploadedMediaAsset,
  WritingAnalysis,
} from './types/scanlab';

export default function App() {
  const [activeTab, setActiveTab] = useState<ScreenTab>('home');
  const [presets, setPresets] = useState<PresetItem[]>(DEFAULT_PRESETS);
  const [activePresetId, setActivePresetId] = useState<string | null>(DEFAULT_PRESETS[0].id);
  const [draftText, setDraftText] = useState<string>(DEFAULT_PRESETS[0].rawText);

  const [analysis, setAnalysis] = useState<WritingAnalysis>(() =>
    analyzeDraftLocally(DEFAULT_PRESETS[0].rawText, {
      title: DEFAULT_PRESETS[0].title,
      presetId: DEFAULT_PRESETS[0].id,
      languageLabel: DEFAULT_PRESETS[0].language,
      sourceType: 'preset',
    })
  );

  const [activeTone, setActiveTone] = useState<RewriteTone>('concise');
  const [heatmapEnabled, setHeatmapEnabled] = useState<boolean>(true);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [copiedRecently, setCopiedRecently] = useState<boolean>(false);

  const [history, setHistory] = useState<WritingAnalysis[]>(() => getLocalAnalyses());
  const [mediaAssets, setMediaAssets] = useState<UploadedMediaAsset[]>([]);
  const [syncState, setSyncState] = useState<SupabaseSyncState>({
    connected: false,
    permissionLimited: false,
    bucketMissing: false,
    lastSyncedAt: null,
    message: 'Supabase 연결 확인 중...',
  });

  // Modals & Drawer
  const [inputModalOpen, setInputModalOpen] = useState(false);
  const [inputModalTab, setInputModalTab] = useState<'paste' | 'camera' | 'upload'>('paste');
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [summaryModalOpen, setSummaryModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const loadInitialData = useCallback(async () => {
    const [{ presets: loadedPresets, sync }, loadedAssets] = await Promise.all([
      fetchSupabasePresets(DEFAULT_PRESETS),
      fetchMediaAssets(),
    ]);
    setPresets(loadedPresets);
    setSyncState(sync);
    setMediaAssets(loadedAssets);
  }, []);

  useEffect(() => {
    void loadInitialData();
  }, [loadInitialData]);

  // Realtime subscription for current analysis ID
  useEffect(() => {
    const unsubscribe = subscribeToAnalysisChanges(analysis.id, () => {
      void loadInitialData();
    });
    return unsubscribe;
  }, [analysis.id, loadInitialData]);

  // Scroll mobile viewport to top on tab switch
  useEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeTab]);

  async function persistAnalysis(nextAnalysis: WritingAnalysis, tone: RewriteTone) {
    setHistory((prev) => {
      const filtered = prev.filter((item) => item.id !== nextAnalysis.id);
      return [nextAnalysis, ...filtered].slice(0, 20);
    });
    const nextSync = await syncAnalysisToSupabase(nextAnalysis, tone);
    setSyncState(nextSync);
  }

  function handleSelectPreset(preset: PresetItem) {
    setActivePresetId(preset.id);
    setDraftText(preset.rawText);
    const computed = analyzeDraftLocally(preset.rawText, {
      title: preset.title,
      presetId: preset.id,
      languageLabel: preset.language,
      sourceType: 'preset',
    });
    setAnalysis(computed);
    void persistAnalysis(computed, activeTone);
  }

  function handleChangeDraftText(nextText: string) {
    setDraftText(nextText);
    if (activePresetId) {
      const matched = presets.find((p) => p.id === activePresetId);
      if (!matched || matched.rawText !== nextText) {
        setActivePresetId(null);
      }
    }
    if (nextText.trim().length >= 5) {
      const liveComputed = analyzeDraftLocally(nextText, {
        id: analysis.id,
        title: nextText.trim().slice(0, 26) + (nextText.trim().length > 26 ? '…' : ''),
        presetId: null,
        sourceType: 'manual',
      });
      setAnalysis(liveComputed);
    }
  }

  async function runDeepAnalysis(
    textToAnalyze: string,
    sourceType: WritingAnalysis['sourceType'],
    mediaAsset?: UploadedMediaAsset
  ) {
    const trimmed = textToAnalyze.trim();
    if (trimmed.length < 5) return;

    setIsAnalyzing(true);
    const localBase = analyzeDraftLocally(trimmed, {
      title:
        presets.find((p) => p.id === activePresetId)?.title ??
        trimmed.slice(0, 28) + (trimmed.length > 28 ? '…' : ''),
      presetId: activePresetId,
      sourceType,
      mediaAssetId: mediaAsset?.id ?? null,
    });

    // If user didn't customize a preset, use calibrated preset metrics immediately and sync
    if (activePresetId && sourceType === 'preset') {
      setAnalysis(localBase);
      await persistAnalysis(localBase, activeTone);
      setIsAnalyzing(false);
      setActiveTab('heatmap');
      return;
    }

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed }),
      });

      if (res.ok) {
        const ai = (await res.json()) as Partial<WritingAnalysis> & {
          rewrites?: {
            concise?: {
              headline: string;
              headlineProb: number;
              bullets: { text: string; prob: number }[];
              microcopy: string;
              microcopyProb: number;
              ctaLabel: string;
              readProbabilityAfter: number;
            };
            friendly?: {
              headline: string;
              headlineProb: number;
              bullets: { text: string; prob: number }[];
              microcopy: string;
              microcopyProb: number;
              ctaLabel: string;
              readProbabilityAfter: number;
            };
            action?: {
              headline: string;
              headlineProb: number;
              bullets: { text: string; prob: number }[];
              microcopy: string;
              microcopyProb: number;
              ctaLabel: string;
              readProbabilityAfter: number;
            };
          };
        };

        const merged: WritingAnalysis = {
          ...localBase,
          languageLabel: ai.languageLabel ?? localBase.languageLabel,
          readProbBefore: ai.readProbBefore ?? localBase.readProbBefore,
          readProbAfter: ai.readProbAfter ?? localBase.readProbAfter,
          scanScoreBefore: ai.scanScoreBefore ?? localBase.scanScoreBefore,
          scanScoreAfter: ai.scanScoreAfter ?? localBase.scanScoreAfter,
          readTimeBeforeSec: ai.readTimeBeforeSec ?? localBase.readTimeBeforeSec,
          readTimeAfterSec: ai.readTimeAfterSec ?? localBase.readTimeAfterSec,
          dropOffWarningTitle: ai.dropOffWarningTitle ?? localBase.dropOffWarningTitle,
          dropOffWarningDetail: ai.dropOffWarningDetail ?? localBase.dropOffWarningDetail,
          overviewInsight: ai.overviewInsight ?? localBase.overviewInsight,
          gazeItems:
            Array.isArray(ai.gazeItems) && ai.gazeItems.length > 0
              ? ai.gazeItems.map((g, idx) => ({
                  ...g,
                  id: `gaze-${idx + 1}`,
                }))
              : localBase.gazeItems,
          rewrites:
            ai.rewrites?.concise && ai.rewrites?.friendly && ai.rewrites?.action
              ? {
                  concise: { ...ai.rewrites.concise, tone: 'concise', toneLabel: '간결하게' },
                  friendly: { ...ai.rewrites.friendly, tone: 'friendly', toneLabel: '친근하게' },
                  action: { ...ai.rewrites.action, tone: 'action', toneLabel: '행동 강조' },
                }
              : localBase.rewrites,
          diagnostics:
            Array.isArray(ai.diagnostics) && ai.diagnostics.length === 4
              ? ai.diagnostics.map((d, idx) => ({
                  ...localBase.diagnostics[idx],
                  ...d,
                  key: localBase.diagnostics[idx].key,
                }))
              : localBase.diagnostics,
          updatedAt: new Date().toISOString(),
        };

        setAnalysis(merged);
        await persistAnalysis(merged, activeTone);
      } else {
        setAnalysis(localBase);
        await persistAnalysis(localBase, activeTone);
      }
    } catch {
      setAnalysis(localBase);
      await persistAnalysis(localBase, activeTone);
    } finally {
      setIsAnalyzing(false);
      setActiveTab('heatmap');
    }
  }

  function handleChangeTone(tone: RewriteTone) {
    setActiveTone(tone);
    const updated: WritingAnalysis = {
      ...analysis,
      readProbAfter: analysis.rewrites[tone].readProbabilityAfter,
      updatedAt: new Date().toISOString(),
    };
    setAnalysis(updated);
    void persistAnalysis(updated, tone);
  }

  function handleToggleDiagnostic(key: DiagnosticKey) {
    const updated = applyDiagnosticToggle(analysis, key);
    setAnalysis(updated);
    setHistory((prev) => [updated, ...prev.filter((i) => i.id !== updated.id)].slice(0, 20));
    void updateDiagnosticsInSupabase(updated.id, updated.diagnostics, {
      readProbAfter: updated.readProbAfter,
      scanScoreAfter: updated.scanScoreAfter,
      readTimeAfterSec: updated.readTimeAfterSec,
    });
    void persistAnalysis(updated, activeTone);
  }

  const activeVariant = analysis.rewrites[activeTone];

  return (
    <div className="min-h-dvh bg-[#EFEFEF] text-[#111111]">
      <div className="mx-auto max-w-[1160px] lg:px-6 lg:py-6 lg:grid lg:grid-cols-[412px_1fr] lg:gap-8 lg:items-start">
        {/* Primary 9:16 Mobile Screen Viewport */}
        <main className="mx-auto w-full max-w-[430px] lg:max-w-[412px] min-h-dvh lg:min-h-0 lg:h-[836px] lg:max-h-[calc(100dvh-48px)] bg-white lg:rounded-[34px] lg:border lg:border-[#D4D4D4] lg:shadow-[0_24px_60px_rgba(17,17,17,0.08)] flex flex-col overflow-hidden">
          <div
            ref={scrollContainerRef}
            className="flex-1 overflow-y-auto scan-scroll"
          >
            {activeTab === 'home' && (
              <HomeScreen
                presets={presets}
                activePresetId={activePresetId}
                draftText={draftText}
                analysis={analysis}
                isAnalyzing={isAnalyzing}
                onSelectPreset={handleSelectPreset}
                onChangeDraftText={handleChangeDraftText}
                onOpenInputModal={(tab = 'paste') => {
                  setInputModalTab(tab);
                  setInputModalOpen(true);
                }}
                onOpenDrawer={() => setDrawerOpen(true)}
                onStartGazeAnalysis={() =>
                  void runDeepAnalysis(draftText, activePresetId ? 'preset' : 'manual')
                }
              />
            )}

            {activeTab === 'heatmap' && (
              <HeatmapScreen
                analysis={analysis}
                heatmapEnabled={heatmapEnabled}
                onToggleHeatmap={() => setHeatmapEnabled((v) => !v)}
                onBack={() => setActiveTab('home')}
                onGoRewrite={() => setActiveTab('rewrite')}
              />
            )}

            {activeTab === 'rewrite' && (
              <RewriteScreen
                analysis={analysis}
                activeTone={activeTone}
                copiedRecently={copiedRecently}
                onChangeTone={handleChangeTone}
                onBack={() => setActiveTab('heatmap')}
                onGoGuide={() => setActiveTab('guide')}
                onOpenExport={() => setExportModalOpen(true)}
              />
            )}

            {activeTab === 'guide' && (
              <DiagnosticsScreen
                analysis={analysis}
                onBack={() => setActiveTab('rewrite')}
                onToggleDiagnostic={handleToggleDiagnostic}
                onOpenSummary={() => setSummaryModalOpen(true)}
              />
            )}
          </div>

          <BottomTabBar activeTab={activeTab} onSelectTab={setActiveTab} />
        </main>

        {/* Desktop Companion Studio Board (visible on lg+ screens so 1440px viewports stay balanced and functional) */}
        <aside className="hidden lg:flex flex-col gap-5">
          {/* Studio Header */}
          <div className="rounded-3xl border border-[#DCDCDC] bg-white p-6 flex items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-[12px] font-medium text-[#6E6E6E]">
                <span className="font-display font-bold text-[#111111]">SCAN LAB</span>
                <span aria-hidden="true">·</span>
                <span>모바일 F-패턴 라이팅 스튜디오</span>
              </div>
              <h2 className="mt-1.5 text-[22px] font-bold tracking-tight text-[#111111]">
                {analysis.title}
              </h2>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setInputModalTab('camera');
                  setInputModalOpen(true);
                }}
                className="min-h-[42px] px-4 rounded-full border border-[#DCDCDC] bg-white hover:bg-[#F5F5F5] text-[13px] font-semibold text-[#111111] flex items-center gap-1.5 transition-colors"
              >
                <Camera className="w-4 h-4" />
                <span>사진 촬영 / OCR</span>
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="min-h-[42px] px-4 rounded-full bg-[#111111] text-white hover:bg-[#242424] text-[13px] font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Database className="w-4 h-4" />
                <span>기록 &amp; 동기화</span>
              </button>
            </div>
          </div>

          {/* 4-Screen Quick Navigator */}
          <div className="grid grid-cols-4 gap-3">
            {(
              [
                { key: 'home', num: '01', label: '초안 & 완독 확률', Icon: Home },
                { key: 'heatmap', num: '02', label: '시선 히트맵', Icon: Eye },
                { key: 'rewrite', num: '03', label: '스캔 구조 재작성', Icon: FileText },
                { key: 'guide', num: '04', label: '작성 진단 가이드', Icon: SlidersHorizontal },
              ] as const
            ).map(({ key, num, label, Icon }) => {
              const active = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`rounded-2xl border p-4 text-left transition-all ${
                    active
                      ? 'bg-[#111111] border-[#111111] text-white'
                      : 'bg-white border-[#DCDCDC] text-[#111111] hover:border-[#111111]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-mono-num text-[11px] font-bold ${
                        active ? 'text-[#A3A3A3]' : 'text-[#6E6E6E]'
                      }`}
                    >
                      {num}
                    </span>
                    <Icon className="w-4 h-4" strokeWidth={1.9} />
                  </div>
                  <div className="mt-2.5 text-[13px] font-bold whitespace-nowrap truncate">
                    {label}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Live Comparison Grid */}
          <div className="grid grid-cols-2 gap-4">
            {/* Gaze Curve Card */}
            <section className="rounded-3xl border border-[#DCDCDC] bg-white p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-[14px] font-bold text-[#111111]">
                  문단별 시선 유지 곡선
                </h3>
                <span className="font-mono-num text-[12px] font-bold text-[#6E6E6E]">
                  스캔 점수 {analysis.scanScoreBefore} → {analysis.scanScoreAfter}
                </span>
              </div>

              <div className="space-y-3">
                {analysis.gazeItems.map((item) => (
                  <div key={`desk-${item.id}`} className="space-y-1">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-[#111111] font-medium truncate max-w-[240px]">
                        {item.orderIndex}. {item.text}
                      </span>
                      <span className="font-mono-num font-bold text-[#111111]">
                        {item.readProbability}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#EFEFEF] overflow-hidden">
                      <div
                        className="h-full bg-[#111111] rounded-full transition-all duration-300"
                        style={{ width: `${item.readProbability}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Rewritten Live Card */}
            <section className="rounded-3xl border border-[#DCDCDC] bg-white p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[14px] font-bold text-[#111111]">
                    최적화 미리보기 ({activeVariant.toneLabel})
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-md bg-[#111111] text-white font-mono-num text-[11.5px] font-bold">
                    {activeVariant.readProbabilityAfter}%
                  </span>
                </div>
                <div className="rounded-2xl bg-[#F7F7F7] border border-[#E5E5E5] p-3.5">
                  <div className="text-[14px] font-bold text-[#111111] whitespace-pre-line leading-snug">
                    {activeVariant.headline}
                  </div>
                  <ul className="mt-2.5 space-y-1.5">
                    {activeVariant.bullets.map((b, i) => (
                      <li
                        key={i}
                        className="text-[12px] text-[#333333] flex items-start gap-2"
                      >
                        <span className="font-mono-num font-bold text-[#111111]">·</span>
                        <span>{b.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#EAEAEA] text-[12px] text-[#6E6E6E]">
                <span className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#111111]" />
                  <span>{syncState.message}</span>
                </span>
                <span className="font-mono-num font-bold text-[#111111]">
                  {analysis.readTimeBeforeSec}초 → {analysis.readTimeAfterSec}초
                </span>
              </div>
            </section>
          </div>
        </aside>
      </div>

      {/* Modals & Drawers */}
      <InputCaptureModal
        isOpen={inputModalOpen}
        initialTab={inputModalTab}
        initialText={draftText}
        onClose={() => setInputModalOpen(false)}
        onApplyText={({ text, sourceType, mediaAsset, autoAnalyze }) => {
          setActivePresetId(null);
          setDraftText(text);
          if (mediaAsset) {
            setMediaAssets((prev) => [mediaAsset, ...prev.filter((a) => a.id !== mediaAsset.id)]);
          }
          if (autoAnalyze) {
            void runDeepAnalysis(text, sourceType, mediaAsset);
          } else {
            const updated = analyzeDraftLocally(text, {
              title: text.slice(0, 26) + (text.length > 26 ? '…' : ''),
              presetId: null,
              sourceType,
              mediaAssetId: mediaAsset?.id ?? null,
            });
            setAnalysis(updated);
            void persistAnalysis(updated, activeTone);
          }
        }}
      />

      <ExportModal
        isOpen={exportModalOpen}
        analysis={analysis}
        activeTone={activeTone}
        onClose={() => setExportModalOpen(false)}
        onCopySuccess={() => {
          setCopiedRecently(true);
          setTimeout(() => setCopiedRecently(false), 2200);
        }}
      />

      <SummaryModal
        isOpen={summaryModalOpen}
        analysis={analysis}
        activeTone={activeTone}
        onClose={() => setSummaryModalOpen(false)}
      />

      <StudioDrawer
        isOpen={drawerOpen}
        syncState={syncState}
        history={history}
        mediaAssets={mediaAssets}
        onClose={() => setDrawerOpen(false)}
        onSelectHistory={(item) => {
          setAnalysis(item);
          setDraftText(item.rawText);
          setActivePresetId(item.presetId);
          setActiveTab('heatmap');
        }}
        onSelectMediaAsset={(asset) => {
          if (asset.extractedText) {
            setDraftText(asset.extractedText);
            setActivePresetId(null);
            void runDeepAnalysis(asset.extractedText, 'upload', asset);
          } else {
            setInputModalTab('upload');
            setInputModalOpen(true);
          }
        }}
        onRetrySync={() => {
          void loadInitialData();
          void persistAnalysis(analysis, activeTone);
        }}
      />
    </div>
  );
}
