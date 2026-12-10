import { useState } from 'react';
import { Check, Copy, Database, History, Image as ImageIcon, RefreshCw, X } from 'lucide-react';
import { SUPABASE_SETUP_SQL } from '../lib/supabase';
import type { SupabaseSyncState, UploadedMediaAsset, WritingAnalysis } from '../types/scanlab';

interface StudioDrawerProps {
  isOpen: boolean;
  syncState: SupabaseSyncState;
  history: WritingAnalysis[];
  mediaAssets: UploadedMediaAsset[];
  onClose: () => void;
  onSelectHistory: (item: WritingAnalysis) => void;
  onSelectMediaAsset: (asset: UploadedMediaAsset) => void;
  onRetrySync: () => void;
}

export function StudioDrawer({
  isOpen,
  syncState,
  history,
  mediaAssets,
  onClose,
  onSelectHistory,
  onSelectMediaAsset,
  onRetrySync,
}: StudioDrawerProps) {
  const [copiedSql, setCopiedSql] = useState(false);

  if (!isOpen) return null;

  async function handleCopySql() {
    try {
      await navigator.clipboard.writeText(SUPABASE_SETUP_SQL);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-start bg-black/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="SCAN LAB 스튜디오 기록 및 미디어"
    >
      <div className="w-full max-w-[340px] h-full bg-white border-r border-[#E5E5E5] flex flex-col shadow-2xl">
        <div className="px-4 h-[54px] border-b border-[#EAEAEA] flex items-center justify-between">
          <span className="font-display font-extrabold text-[16px] tracking-tight text-[#111111]">
            SCAN LAB 기록
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl hover:bg-[#F2F2F2]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5 scan-scroll">
          {/* Supabase Connection Card */}
          <section className="rounded-2xl border border-[#E5E5E5] bg-[#F7F7F7] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[12px] font-bold text-[#111111]">
                <Database className="w-3.5 h-3.5" />
                <span>Supabase 동기화</span>
              </div>
              <button
                type="button"
                onClick={onRetrySync}
                className="min-h-[28px] px-2.5 rounded-md bg-white border border-[#DCDCDC] text-[11px] font-semibold text-[#111111] flex items-center gap-1 hover:bg-[#EFEFEF]"
              >
                <RefreshCw className="w-3 h-3" />
                <span>재연결</span>
              </button>
            </div>
            <p className="text-[11.5px] leading-[1.45] text-[#6E6E6E]">
              {syncState.message}
            </p>
            {(syncState.permissionLimited || syncState.bucketMissing) && (
              <div className="pt-1.5 border-t border-[#E5E5E5] space-y-1.5">
                <p className="text-[11px] text-[#555555]">
                  Supabase SQL Editor에서 아래 공개 정책 SQL을 실행하면 클라우드 DB/스토리지에 실시간 저장됩니다.
                </p>
                <button
                  type="button"
                  onClick={() => void handleCopySql()}
                  className="w-full min-h-[34px] rounded-lg bg-[#111111] text-white text-[11.5px] font-semibold flex items-center justify-center gap-1.5"
                >
                  {copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedSql ? 'SQL 복사 완료' : '권한 설정 SQL 복사'}</span>
                </button>
              </div>
            )}
          </section>

          {/* Recent Analyses */}
          <section className="space-y-2">
            <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-[#111111]">
              <History className="w-3.5 h-3.5" />
              <span>최근 분석 기록 ({history.length})</span>
            </div>
            {history.length === 0 ? (
              <p className="text-[12px] text-[#6E6E6E] py-2">
                분석을 실행하면 이곳에 기록이 저장됩니다.
              </p>
            ) : (
              <div className="space-y-1.5">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectHistory(item);
                      onClose();
                    }}
                    className="w-full text-left rounded-xl border border-[#E5E5E5] bg-white hover:bg-[#F7F7F7] p-2.5 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-bold text-[#111111] truncate">
                        {item.title}
                      </span>
                      <span className="font-mono-num text-[11px] font-bold text-[#111111] shrink-0">
                        {item.readProbBefore}%→{item.readProbAfter}%
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#6E6E6E] line-clamp-1">
                      {item.rawText}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Uploaded Media Assets */}
          <section className="space-y-2">
            <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-[#111111]">
              <ImageIcon className="w-3.5 h-3.5" />
              <span>업로드된 촬영 이미지 ({mediaAssets.length})</span>
            </div>
            {mediaAssets.length === 0 ? (
              <p className="text-[12px] text-[#6E6E6E] py-2">
                사진 촬영 또는 이미지 업로드 시 자동 보관됩니다.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {mediaAssets.map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => {
                      onSelectMediaAsset(asset);
                      onClose();
                    }}
                    className="rounded-xl border border-[#E5E5E5] overflow-hidden bg-[#F7F7F7] text-left hover:border-[#111111] transition-colors"
                  >
                    <div className="aspect-[4/3] bg-white overflow-hidden">
                      <img
                        src={asset.publicUrl}
                        alt={asset.fileName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-2">
                      <div className="text-[10.5px] font-semibold text-[#111111] truncate">
                        {asset.fileName}
                      </div>
                      <div className="text-[10px] text-[#6E6E6E] truncate">
                        {asset.extractedText || '텍스트 직접 편집'}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
