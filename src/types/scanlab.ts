export type ScreenTab = 'home' | 'heatmap' | 'rewrite' | 'guide';

export type RewriteTone = 'concise' | 'friendly' | 'action';

export type DiagnosticKey =
  | 'front_loaded'
  | 'f_pattern'
  | 'reassurance_microcopy'
  | 'clear_cta';

export interface PresetItem {
  id: string;
  label: string;
  title: string;
  language: string;
  rawText: string;
  category: string;
}

export interface GazeProbabilityItem {
  id: string;
  orderIndex: number;
  text: string;
  readProbability: number;
  gazeDensity: number;
  isDropOffZone: boolean;
  reason: string;
}

export interface RewriteBullet {
  text: string;
  prob: number;
}

export interface RewriteVariant {
  tone: RewriteTone;
  toneLabel: string;
  headline: string;
  headlineProb: number;
  bullets: RewriteBullet[];
  microcopy: string;
  microcopyProb: number;
  ctaLabel: string;
  readProbabilityAfter: number;
}

export interface DiagnosticItem {
  key: DiagnosticKey;
  title: string;
  description: string;
  applied: boolean;
  impactPoints: number;
  tipText: string;
}

export interface UploadedMediaAsset {
  id: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  publicUrl: string;
  extractedText: string;
  storageMode: 'supabase' | 'local';
  createdAt: string;
}

export interface WritingAnalysis {
  id: string;
  title: string;
  presetId: string | null;
  languageLabel: string;
  rawText: string;
  charCount: number;
  readProbBefore: number;
  readProbAfter: number;
  scanScoreBefore: number;
  scanScoreAfter: number;
  readTimeBeforeSec: number;
  readTimeAfterSec: number;
  dropOffWarningTitle: string;
  dropOffWarningDetail: string;
  overviewInsight: string;
  gazeItems: GazeProbabilityItem[];
  rewrites: Record<RewriteTone, RewriteVariant>;
  diagnostics: DiagnosticItem[];
  sourceType: 'preset' | 'manual' | 'clipboard' | 'camera' | 'upload';
  mediaAssetId?: string | null;
  updatedAt: string;
}

export interface SupabaseSyncState {
  connected: boolean;
  permissionLimited: boolean;
  bucketMissing: boolean;
  lastSyncedAt: string | null;
  message: string;
}
