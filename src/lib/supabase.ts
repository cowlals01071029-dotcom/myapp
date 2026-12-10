import { createClient, type RealtimeChannel } from '@supabase/supabase-js';
import type {
  DiagnosticItem,
  GazeProbabilityItem,
  PresetItem,
  RewriteTone,
  RewriteVariant,
  SupabaseSyncState,
  UploadedMediaAsset,
  WritingAnalysis,
} from '../types/scanlab';

export const SUPABASE_URL = 'https://uywaolevtfryjrivwidb.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_e76zC4KZZK1lQjEOK303AQ_rEarTJ2V';
export const SUPABASE_STORAGE_BUCKET = 'scan-lab-media';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

const LOCAL_ANALYSES_KEY = 'scanlab_analyses_v1';
const LOCAL_ASSETS_KEY = 'scanlab_media_assets_v1';

export const SUPABASE_SETUP_SQL = `-- SCAN LAB Supabase 공개 접근 및 스토리지 권한 설정
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO anon, authenticated;

ALTER TABLE public.content_presets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.writing_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gaze_probability_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scannable_rewrites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.writing_diagnostics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uploaded_media_assets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anon full access presets" ON public.content_presets FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow anon full access analyses" ON public.writing_analyses FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow anon full access gaze" ON public.gaze_probability_items FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow anon full access rewrites" ON public.scannable_rewrites FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow anon full access diagnostics" ON public.writing_diagnostics FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow anon full access media" ON public.uploaded_media_assets FOR ALL TO anon USING (true) WITH CHECK (true);

INSERT INTO storage.buckets (id, name, public)
VALUES ('scan-lab-media', 'scan-lab-media', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public scan-lab-media access" ON storage.objects FOR ALL TO anon
USING (bucket_id = 'scan-lab-media') WITH CHECK (bucket_id = 'scan-lab-media');`;

function isPermissionOrSchemaError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const code = error.code ?? '';
  const msg = (error.message ?? '').toLowerCase();
  return (
    code === '42501' ||
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('permission denied') ||
    msg.includes('row-level security')
  );
}

export function getLocalAnalyses(): WritingAnalysis[] {
  try {
    const raw = localStorage.getItem(LOCAL_ANALYSES_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as WritingAnalysis[];
  } catch {
    return [];
  }
}

function saveLocalAnalysis(analysis: WritingAnalysis): void {
  try {
    const existing = getLocalAnalyses().filter((item) => item.id !== analysis.id);
    const updated = [analysis, ...existing].slice(0, 20);
    localStorage.setItem(LOCAL_ANALYSES_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota failures
  }
}

export function getLocalMediaAssets(): UploadedMediaAsset[] {
  try {
    const raw = localStorage.getItem(LOCAL_ASSETS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as UploadedMediaAsset[];
  } catch {
    return [];
  }
}

function saveLocalMediaAsset(asset: UploadedMediaAsset): void {
  try {
    const existing = getLocalMediaAssets().filter((item) => item.id !== asset.id);
    localStorage.setItem(LOCAL_ASSETS_KEY, JSON.stringify([asset, ...existing].slice(0, 24)));
  } catch {
    // ignore storage quota failures
  }
}

export async function fetchSupabasePresets(
  fallbackPresets: PresetItem[]
): Promise<{ presets: PresetItem[]; sync: SupabaseSyncState }> {
  try {
    const { data, error } = await supabase
      .from('content_presets')
      .select('*')
      .order('created_at', { ascending: true })
      .limit(10);

    if (error) {
      const permissionLimited = isPermissionOrSchemaError(error);
      return {
        presets: fallbackPresets,
        sync: {
          connected: false,
          permissionLimited,
          bucketMissing: false,
          lastSyncedAt: null,
          message: permissionLimited
            ? 'Supabase 테이블 권한(anon) 대기 중 · 로컬 스튜디오 모드로 실시간 작동 중'
            : error.message,
        },
      };
    }

    if (!data || data.length === 0) {
      return {
        presets: fallbackPresets,
        sync: {
          connected: true,
          permissionLimited: false,
          bucketMissing: false,
          lastSyncedAt: new Date().toISOString(),
          message: 'Supabase 연결됨',
        },
      };
    }

    const mapped: PresetItem[] = data.map((row: Record<string, unknown>, idx: number) => ({
      id: String(row.id ?? `preset-${idx + 1}`),
      label: String(row.label ?? row.tab_label ?? `샘플 ${idx + 1}`),
      title: String(row.title ?? row.name ?? `샘플 ${idx + 1}`),
      language: String(row.language ?? '한국어'),
      rawText: String(row.raw_text ?? row.content ?? row.body ?? fallbackPresets[idx]?.rawText ?? ''),
      category: String(row.category ?? '모바일 UX'),
    }));

    return {
      presets: mapped.length >= 3 ? mapped.slice(0, 3) : [...mapped, ...fallbackPresets.slice(mapped.length)],
      sync: {
        connected: true,
        permissionLimited: false,
        bucketMissing: false,
        lastSyncedAt: new Date().toISOString(),
        message: 'Supabase 연결됨',
      },
    };
  } catch (err) {
    return {
      presets: fallbackPresets,
      sync: {
        connected: false,
        permissionLimited: false,
        bucketMissing: false,
        lastSyncedAt: null,
        message: err instanceof Error ? err.message : '네트워크 오프라인 모드',
      },
    };
  }
}

export async function syncAnalysisToSupabase(
  analysis: WritingAnalysis,
  activeTone: RewriteTone
): Promise<SupabaseSyncState> {
  saveLocalAnalysis(analysis);

  try {
    const { error: analysisError } = await supabase.from('writing_analyses').upsert(
      {
        id: analysis.id,
        title: analysis.title,
        preset_id: analysis.presetId,
        raw_text: analysis.rawText,
        language: analysis.languageLabel,
        char_count: analysis.charCount,
        read_prob_before: analysis.readProbBefore,
        read_prob_after: analysis.readProbAfter,
        scan_score_before: analysis.scanScoreBefore,
        scan_score_after: analysis.scanScoreAfter,
        read_time_before_sec: analysis.readTimeBeforeSec,
        read_time_after_sec: analysis.readTimeAfterSec,
        source_type: analysis.sourceType,
        media_asset_id: analysis.mediaAssetId ?? null,
        updated_at: analysis.updatedAt,
      },
      { onConflict: 'id' }
    );

    if (analysisError) {
      const permissionLimited = isPermissionOrSchemaError(analysisError);
      return {
        connected: false,
        permissionLimited,
        bucketMissing: false,
        lastSyncedAt: null,
        message: permissionLimited
          ? 'Supabase RLS/권한 설정 대기 중 · 브라우저 로컬 저장소에 자동 백업됨'
          : analysisError.message,
      };
    }

    // Sync child tables in parallel
    await supabase.from('gaze_probability_items').delete().eq('analysis_id', analysis.id);
    if (analysis.gazeItems.length > 0) {
      await supabase.from('gaze_probability_items').insert(
        analysis.gazeItems.map((item: GazeProbabilityItem) => ({
          id: item.id,
          analysis_id: analysis.id,
          order_index: item.orderIndex,
          segment_text: item.text,
          read_probability: item.readProbability,
          gaze_density: item.gazeDensity,
          is_drop_off_zone: item.isDropOffZone,
          reason: item.reason,
        }))
      );
    }

    const activeRewrite: RewriteVariant = analysis.rewrites[activeTone];
    await supabase.from('scannable_rewrites').delete().eq('analysis_id', analysis.id);
    await supabase.from('scannable_rewrites').insert(
      (Object.values(analysis.rewrites) as RewriteVariant[]).map((variant) => ({
        analysis_id: analysis.id,
        tone: variant.tone,
        is_active: variant.tone === activeRewrite.tone,
        headline: variant.headline,
        headline_prob: variant.headlineProb,
        bullets: variant.bullets,
        microcopy: variant.microcopy,
        microcopy_prob: variant.microcopyProb,
        cta_label: variant.ctaLabel,
        read_probability_after: variant.readProbabilityAfter,
      }))
    );

    await supabase.from('writing_diagnostics').delete().eq('analysis_id', analysis.id);
    await supabase.from('writing_diagnostics').insert(
      analysis.diagnostics.map((diag: DiagnosticItem) => ({
        analysis_id: analysis.id,
        technique_key: diag.key,
        title: diag.title,
        description: diag.description,
        is_applied: diag.applied,
        impact_points: diag.impactPoints,
        tip_text: diag.tipText,
      }))
    );

    return {
      connected: true,
      permissionLimited: false,
      bucketMissing: false,
      lastSyncedAt: new Date().toISOString(),
      message: 'Supabase PostgreSQL 동기화 완료',
    };
  } catch (err) {
    return {
      connected: false,
      permissionLimited: false,
      bucketMissing: false,
      lastSyncedAt: null,
      message: err instanceof Error ? err.message : '로컬 저장소에 저장됨',
    };
  }
}

export async function updateDiagnosticsInSupabase(
  analysisId: string,
  diagnostics: DiagnosticItem[],
  updatedMetrics: {
    readProbAfter: number;
    scanScoreAfter: number;
    readTimeAfterSec: number;
  }
): Promise<void> {
  try {
    await supabase
      .from('writing_analyses')
      .update({
        read_prob_after: updatedMetrics.readProbAfter,
        scan_score_after: updatedMetrics.scanScoreAfter,
        read_time_after_sec: updatedMetrics.readTimeAfterSec,
        updated_at: new Date().toISOString(),
      })
      .eq('id', analysisId);

    await supabase.from('writing_diagnostics').delete().eq('analysis_id', analysisId);
    await supabase.from('writing_diagnostics').insert(
      diagnostics.map((diag) => ({
        analysis_id: analysisId,
        technique_key: diag.key,
        title: diag.title,
        description: diag.description,
        is_applied: diag.applied,
        impact_points: diag.impactPoints,
        tip_text: diag.tipText,
      }))
    );
  } catch {
    // Graceful fallback handled in caller via localStorage
  }
}

export async function uploadMediaAsset(
  file: Blob,
  fileName: string,
  mimeType: string,
  extractedText: string,
  dataUrlFallback: string
): Promise<{ asset: UploadedMediaAsset; bucketMissing: boolean }> {
  const assetId = crypto.randomUUID();
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `captures/${Date.now()}_${safeName}`;

  try {
    const { error: uploadError } = await supabase.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .upload(storagePath, file, {
        contentType: mimeType || 'image/jpeg',
        upsert: true,
      });

    if (uploadError) {
      const localAsset: UploadedMediaAsset = {
        id: assetId,
        fileName,
        mimeType,
        fileSize: file.size,
        publicUrl: dataUrlFallback,
        extractedText,
        storageMode: 'local',
        createdAt: new Date().toISOString(),
      };
      saveLocalMediaAsset(localAsset);
      return {
        asset: localAsset,
        bucketMissing:
          uploadError.message.toLowerCase().includes('bucket') ||
          uploadError.message.toLowerCase().includes('not found'),
      };
    }

    const { data: urlData } = supabase.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .getPublicUrl(storagePath);

    const publicUrl = urlData.publicUrl || dataUrlFallback;

    const asset: UploadedMediaAsset = {
      id: assetId,
      fileName,
      mimeType,
      fileSize: file.size,
      publicUrl,
      extractedText,
      storageMode: 'supabase',
      createdAt: new Date().toISOString(),
    };

    await supabase.from('uploaded_media_assets').insert({
      id: asset.id,
      file_name: asset.fileName,
      mime_type: asset.mimeType,
      file_size: asset.fileSize,
      storage_path: storagePath,
      public_url: asset.publicUrl,
      extracted_text: asset.extractedText,
      created_at: asset.createdAt,
    });

    saveLocalMediaAsset(asset);
    return { asset, bucketMissing: false };
  } catch {
    const localAsset: UploadedMediaAsset = {
      id: assetId,
      fileName,
      mimeType,
      fileSize: file.size,
      publicUrl: dataUrlFallback,
      extractedText,
      storageMode: 'local',
      createdAt: new Date().toISOString(),
    };
    saveLocalMediaAsset(localAsset);
    return { asset: localAsset, bucketMissing: true };
  }
}

export async function fetchMediaAssets(): Promise<UploadedMediaAsset[]> {
  const localAssets = getLocalMediaAssets();
  try {
    const { data, error } = await supabase
      .from('uploaded_media_assets')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(12);

    if (error || !data) {
      return localAssets;
    }

    const remoteAssets: UploadedMediaAsset[] = data.map((row: Record<string, unknown>) => ({
      id: String(row.id ?? crypto.randomUUID()),
      fileName: String(row.file_name ?? 'capture.jpg'),
      mimeType: String(row.mime_type ?? 'image/jpeg'),
      fileSize: Number(row.file_size ?? 0),
      publicUrl: String(row.public_url ?? ''),
      extractedText: String(row.extracted_text ?? ''),
      storageMode: 'supabase',
      createdAt: String(row.created_at ?? new Date().toISOString()),
    }));

    const seen = new Set(remoteAssets.map((a) => a.id));
    return [...remoteAssets, ...localAssets.filter((a) => !seen.has(a.id))];
  } catch {
    return localAssets;
  }
}

export function subscribeToAnalysisChanges(
  analysisId: string,
  onRemoteUpdate: () => void
): () => void {
  const channel: RealtimeChannel = supabase
    .channel(`scanlab-${analysisId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'writing_analyses', filter: `id=eq.${analysisId}` },
      onRemoteUpdate
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'writing_diagnostics', filter: `analysis_id=eq.${analysisId}` },
      onRemoteUpdate
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
