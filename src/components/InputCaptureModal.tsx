import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ClipboardPaste,
  ImagePlus,
  Loader2,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import { uploadMediaAsset } from '../lib/supabase';
import type { UploadedMediaAsset } from '../types/scanlab';

interface InputCaptureModalProps {
  isOpen: boolean;
  initialTab: 'paste' | 'camera' | 'upload';
  initialText: string;
  onClose: () => void;
  onApplyText: (params: {
    text: string;
    sourceType: 'manual' | 'clipboard' | 'camera' | 'upload';
    mediaAsset?: UploadedMediaAsset;
    autoAnalyze: boolean;
  }) => void;
}

export function InputCaptureModal({
  isOpen,
  initialTab,
  initialText,
  onClose,
  onApplyText,
}: InputCaptureModalProps) {
  const [activeMode, setActiveMode] = useState<'paste' | 'camera' | 'upload'>(initialTab);
  const [textValue, setTextValue] = useState(initialText);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploadedAsset, setUploadedAsset] = useState<UploadedMediaAsset | undefined>(undefined);
  const [cameraActive, setCameraActive] = useState(false);
  const [sourceKind, setSourceKind] = useState<'manual' | 'clipboard' | 'camera' | 'upload'>('manual');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveMode(initialTab);
      setTextValue(initialText);
      setErrorMsg(null);
      setStatusNote(null);
    } else {
      stopCameraStream();
    }
  }, [isOpen, initialTab, initialText]);

  useEffect(() => {
    if (isOpen && activeMode === 'camera') {
      void startCameraStream();
    } else {
      stopCameraStream();
    }
    return () => {
      stopCameraStream();
    };
  }, [isOpen, activeMode]);

  function stopCameraStream() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }

  async function startCameraStream() {
    setErrorMsg(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraActive(false);
      setStatusNote('브라우저 카메라 API를 사용할 수 없어 기기 카메라 업로드를 사용합니다.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch {
      setCameraActive(false);
      setStatusNote('실시간 카메라 권한이 허용되지 않았습니다. 아래 촬영 버튼을 이용해 주세요.');
    }
  }

  async function handleClipboardPaste() {
    setErrorMsg(null);
    try {
      const clip = await navigator.clipboard.readText();
      if (clip && clip.trim().length > 0) {
        setTextValue(clip.trim());
        setSourceKind('clipboard');
        setStatusNote('클립보드 텍스트를 불러왔습니다.');
      } else {
        setErrorMsg('클립보드에 복사된 텍스트가 없습니다. 아래 입력란에 직접 붙여넣어 주세요.');
      }
    } catch {
      setErrorMsg('브라우저 클립보드 접근 권한이 없습니다. 입력란에서 Ctrl+V / 길게 눌러 붙여넣으세요.');
    }
  }

  async function processImageBlob(
    blob: Blob,
    fileName: string,
    mimeType: string,
    mode: 'camera' | 'upload'
  ) {
    setIsProcessing(true);
    setErrorMsg(null);
    setStatusNote('이미지에서 텍스트를 추출하고 스토리지에 저장 중입니다...');
    setSourceKind(mode);

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('이미지를 읽을 수 없습니다.'));
        reader.readAsDataURL(blob);
      });

      setPreviewUrl(dataUrl);

      let extracted = '';
      let ocrNotice = '';
      try {
        const ocrRes = await fetch('/api/ocr', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: dataUrl,
            mimeType,
          }),
        });
        const ocrData = (await ocrRes.json()) as {
          extractedText?: string;
          detectedLanguage?: string;
          error?: string;
        };

        if (!ocrRes.ok) {
          ocrNotice = ocrData.error || '자동 텍스트 추출에 실패했습니다. 직접 내용을 수정할 수 있습니다.';
        } else if (ocrData.extractedText) {
          extracted = ocrData.extractedText;
          ocrNotice = `텍스트 추출 완료 (${ocrData.detectedLanguage || '한국어'})`;
        } else {
          ocrNotice = '이미지에서 읽을 수 있는 글자를 찾지 못했습니다. 아래 입력란에 직접 보완해 주세요.';
        }
      } catch {
        ocrNotice = '네트워크 상태가 불안정해 자동 추출을 건너뛰었습니다. 아래 입력란에 직접 작성해 주세요.';
      }

      const { asset, bucketMissing } = await uploadMediaAsset(
        blob,
        fileName,
        mimeType,
        extracted,
        dataUrl
      );

      setUploadedAsset(asset);
      if (extracted) {
        setTextValue(extracted);
      }

      const storageMsg =
        asset.storageMode === 'supabase'
          ? 'Supabase scan-lab-media 저장 완료'
          : bucketMissing
            ? '로컬 스튜디오 미디어 보관함 저장 완료'
            : '미디어 보관함 저장 완료';

      setStatusNote(`${ocrNotice} · ${storageMsg}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '이미지 처리에 실패했습니다.');
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleCaptureFrame() {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1080;
    canvas.height = video.videoHeight || 1440;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.9)
    );
    if (!blob) return;

    stopCameraStream();
    await processImageBlob(blob, `camera_${Date.now()}.jpg`, 'image/jpeg', 'camera');
  }

  async function handleFileSelect(file: File | undefined, mode: 'camera' | 'upload') {
    if (!file) return;
    await processImageBlob(file, file.name, file.type || 'image/jpeg', mode);
  }

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="초안 붙여넣기 및 사진 텍스트 추출"
    >
      <div className="w-full max-w-[430px] max-h-[90vh] flex flex-col bg-white rounded-t-3xl sm:rounded-3xl border border-[#E5E5E5] shadow-2xl overflow-hidden">
        {/* Handle + Header */}
        <div className="px-4 pt-3 pb-3 border-b border-[#EAEAEA] flex items-center justify-between">
          <div>
            <h2 className="text-[15.5px] font-bold text-[#111111]">
              초안 입력 &amp; 사진 OCR
            </h2>
            <p className="text-[11.5px] text-[#6E6E6E]">
              텍스트 붙여넣기, 카메라 촬영, 이미지 업로드 지원
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#111111] hover:bg-[#F2F2F2]"
          >
            <X className="w-5 h-5" strokeWidth={2} />
          </button>
        </div>

        {/* Mode Segmented Bar */}
        <div className="px-4 pt-3">
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#F2F2F2] rounded-xl border border-[#E5E5E5]">
            <button
              type="button"
              onClick={() => setActiveMode('paste')}
              className={`min-h-[36px] rounded-lg text-[12px] font-semibold flex items-center justify-center gap-1 transition-all ${
                activeMode === 'paste' ? 'bg-[#111111] text-white' : 'text-[#6E6E6E] hover:text-[#111111]'
              }`}
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
              <span>텍스트</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('camera')}
              className={`min-h-[36px] rounded-lg text-[12px] font-semibold flex items-center justify-center gap-1 transition-all ${
                activeMode === 'camera' ? 'bg-[#111111] text-white' : 'text-[#6E6E6E] hover:text-[#111111]'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>카메라 촬영</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('upload')}
              className={`min-h-[36px] rounded-lg text-[12px] font-semibold flex items-center justify-center gap-1 transition-all ${
                activeMode === 'upload' ? 'bg-[#111111] text-white' : 'text-[#6E6E6E] hover:text-[#111111]'
              }`}
            >
              <ImagePlus className="w-3.5 h-3.5" />
              <span>사진 업로드</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3 scan-scroll">
          {activeMode === 'paste' && (
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleClipboardPaste}
                className="min-h-[36px] px-3 rounded-xl border border-[#111111] bg-white hover:bg-[#F4F4F4] text-[12px] font-semibold text-[#111111] flex items-center gap-1.5"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                <span>클립보드에서 불러오기</span>
              </button>
              <button
                type="button"
                onClick={() => setTextValue('')}
                className="min-h-[36px] px-3 rounded-xl text-[12px] font-medium text-[#6E6E6E] hover:text-[#111111]"
              >
                비우기
              </button>
            </div>
          )}

          {activeMode === 'camera' && (
            <div className="space-y-2.5">
              {cameraActive ? (
                <div className="relative rounded-2xl overflow-hidden bg-[#111111] aspect-[4/3] border border-[#E5E5E5]">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleCaptureFrame}
                      className="min-h-[44px] px-5 rounded-full bg-white text-[#111111] text-[13px] font-bold shadow-lg flex items-center gap-1.5 active:scale-95 transition-transform"
                    >
                      <Camera className="w-4 h-4" />
                      <span>사진 촬영 &amp; 글자 추출</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#C8C8C8] bg-[#F7F7F7] p-4 text-center space-y-2.5">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="촬영된 문서 미리보기"
                      className="w-full max-h-44 object-contain rounded-xl bg-white border border-[#E5E5E5]"
                    />
                  ) : (
                    <Camera className="w-7 h-7 mx-auto text-[#111111]" strokeWidth={1.7} />
                  )}
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => void startCameraStream()}
                      className="min-h-[38px] px-3.5 rounded-full bg-[#111111] text-white text-[12px] font-semibold flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>실시간 카메라 켜기</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => nativeCameraInputRef.current?.click()}
                      className="min-h-[38px] px-3.5 rounded-full border border-[#111111] bg-white text-[#111111] text-[12px] font-semibold flex items-center gap-1.5"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>기기 카메라 열기</span>
                    </button>
                  </div>
                  <input
                    ref={nativeCameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => void handleFileSelect(e.target.files?.[0], 'camera')}
                  />
                </div>
              )}
            </div>
          )}

          {activeMode === 'upload' && (
            <div className="rounded-2xl border border-dashed border-[#C8C8C8] bg-[#F7F7F7] p-4 text-center space-y-2.5">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="업로드된 이미지 미리보기"
                  className="w-full max-h-44 object-contain rounded-xl bg-white border border-[#E5E5E5]"
                />
              ) : (
                <Upload className="w-7 h-7 mx-auto text-[#111111]" strokeWidth={1.7} />
              )}
              <p className="text-[12px] text-[#6E6E6E]">
                문서, 화면 캡처, 포스터 사진을 선택하면 텍스트를 자동 추출합니다.
              </p>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => galleryInputRef.current?.click()}
                className="min-h-[40px] px-4 rounded-full bg-[#111111] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5"
              >
                <ImagePlus className="w-4 h-4" />
                <span>갤러리에서 이미지 선택</span>
              </button>
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handleFileSelect(e.target.files?.[0], 'upload')}
              />
            </div>
          )}

          {/* Processing / Status Feedback */}
          {isProcessing && (
            <div className="rounded-xl bg-[#F4F4F4] border border-[#E2E2E2] px-3 py-2.5 flex items-center gap-2 text-[12px] font-medium text-[#111111]">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>{statusNote || '처리 중...'}</span>
            </div>
          )}

          {!isProcessing && statusNote && (
            <div className="rounded-xl bg-[#F4F4F4] border border-[#E2E2E2] px-3 py-2 text-[11.5px] text-[#111111]">
              {statusNote}
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl bg-[#111111] text-white px-3 py-2 text-[11.5px]">
              {errorMsg}
            </div>
          )}

          {/* Editable Draft / OCR Output */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="modal-draft-textarea"
                className="text-[12px] font-bold text-[#111111]"
              >
                추출 / 편집 텍스트
              </label>
              <span className="font-mono-num text-[11.5px] text-[#6E6E6E]">
                {textValue.trim().length}자
              </span>
            </div>
            <textarea
              id="modal-draft-textarea"
              value={textValue}
              onChange={(e) => setTextValue(e.target.value)}
              rows={5}
              placeholder="텍스트를 입력하거나 붙여넣으세요..."
              className="w-full rounded-2xl border border-[#DCDCDC] bg-white p-3 text-[13px] leading-[1.6] text-[#111111] focus:outline-none focus:border-[#111111] scan-scroll"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-4 py-3 border-t border-[#EAEAEA] bg-white flex items-center gap-2">
          <button
            type="button"
            disabled={textValue.trim().length < 5 || isProcessing}
            onClick={() => {
              onApplyText({
                text: textValue.trim(),
                sourceType: sourceKind,
                mediaAsset: uploadedAsset,
                autoAnalyze: false,
              });
              onClose();
            }}
            className="min-h-[46px] px-4 rounded-full border border-[#111111] text-[#111111] text-[13px] font-semibold hover:bg-[#F5F5F5] disabled:opacity-40 whitespace-nowrap"
          >
            초안만 적용
          </button>
          <button
            type="button"
            disabled={textValue.trim().length < 5 || isProcessing}
            onClick={() => {
              onApplyText({
                text: textValue.trim(),
                sourceType: sourceKind,
                mediaAsset: uploadedAsset,
                autoAnalyze: true,
              });
              onClose();
            }}
            className="flex-1 min-h-[46px] rounded-full bg-[#111111] text-white text-[13px] font-semibold hover:bg-[#242424] disabled:opacity-40 whitespace-nowrap"
          >
            시선 분석 시작하기
          </button>
        </div>
      </div>
    </div>
  );
}
