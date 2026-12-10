import type {
  DiagnosticItem,
  DiagnosticKey,
  GazeProbabilityItem,
  PresetItem,
  RewriteTone,
  RewriteVariant,
  WritingAnalysis,
} from '../types/scanlab';

export const DEFAULT_PRESETS: PresetItem[] = [
  {
    id: 'preset-sample-1',
    label: '샘플 1',
    title: '멤버십 무료 체험 및 자동 결제 안내',
    language: '한국어',
    category: '구독 전환 카피',
    rawText:
      '안녕하세요 고객님, 이번에 저희 프리미엄 멤버십에 새롭게 가입하시면 첫 한 달 동안 모든 기능을 비용 부담 없이 자유롭게 무료로 체험해 보실 수 있는 특별한 혜택을 제공하고 있습니다. 다만 무료 체험 기간이 종료되기 하루 전까지 별도로 해지 신청을 완료하지 않으실 경우 등록하신 결제 수단을 통해 다음 달 정기 구독 요금이 자동으로 청구될 수 있으니 이용에 참고해 주시고, 기타 궁금하신 사항이나 환불 관련 문의가 있으시면 언제든지 앱 내 고객센터를 통해 1:1 상담을 남겨주시기 바랍니다.',
  },
  {
    id: 'preset-sample-2',
    label: '샘플 2',
    title: 'B2B 디자인 시스템 웨비나 초대장',
    language: '한국어',
    category: '이벤트 등록 안내',
    rawText:
      '다가오는 목요일 오후 3시에 진행되는 프로덕트 디자인 팀의 차세대 디자인 시스템 구축 사례 온라인 세미나에 여러분을 정중히 초대합니다. 이번 세션에서는 지난 1년간 디자인 토큰을 통합하고 개발팀과의 핸드오프 시간을 60% 이상 단축했던 실제 시행착오와 실무 적용 노하우를 가감 없이 공유할 예정이며, 참석을 원하시는 분들은 하단의 사전 등록 페이지로 이동하여 소속과 이메일 주소를 입력해 주시면 행사 당일 오전에 접속 링크를 일괄 발송해 드리겠습니다.',
  },
  {
    id: 'preset-sample-3',
    label: '샘플 3',
    title: '모바일 앱 v4.2 업데이트 및 백업 공지',
    language: '한국어',
    category: '서비스 공지사항',
    rawText:
      '더 나은 서비스 환경과 안정적인 데이터 동기화를 제공하기 위해 다음 주 월요일 새벽 2시부터 약 3시간 동안 전체 서버 점검 및 모바일 앱 대규모 업데이트 작업이 진행될 예정입니다. 작업이 진행되는 동안에는 일시적으로 노트 작성 및 클라우드 불러오기 기능의 사용이 제한될 수 있으며, 기존 기기에 임시 저장된 오프라인 메모가 유실되지 않도록 점검 시작 전까지 반드시 설정 메뉴의 수동 백업 버튼을 눌러 최신 상태로 동기화를 마쳐주실 것을 권장드립니다.',
  },
];

function splitIntoScannableSegments(text: string): string[] {
  const cleaned = text.replace(/\r\n/g, '\n').trim();
  if (!cleaned) return [];

  const paragraphSplit = cleaned
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (paragraphSplit.length >= 3) {
    return paragraphSplit.slice(0, 6);
  }

  // Split by Korean/English sentence endings or natural clause breaks
  const sentences = cleaned
    .split(/(?<=[.!?다요죠]\s)|(?<=,\s|;\s)/g)
    .map((s) => s.trim())
    .filter((s) => s.length > 4);

  if (sentences.length >= 4) {
    return sentences.slice(0, 5);
  }

  // Fallback: chunk by ~48-65 chars cleanly on spaces
  const words = cleaned.split(/\s+/);
  const chunks: string[] = [];
  let current = '';
  for (const word of words) {
    if ((current + ' ' + word).trim().length > 56 && current.length > 0) {
      chunks.push(current.trim());
      current = word;
    } else {
      current = (current + ' ' + word).trim();
    }
  }
  if (current) chunks.push(current.trim());
  return chunks.slice(0, 5);
}

function buildBulletsFromText(text: string, tone: RewriteTone): { text: string; prob: number }[] {
  const segments = splitIntoScannableSegments(text);
  const baseProbs = [78, 72, 65];

  if (segments.length === 0) {
    return [
      { text: '핵심 혜택과 대상 조건을 첫 화면에 바로 배치하세요.', prob: 78 },
      { text: '긴 문장을 15자~25자 단위로 끊어 시선 체류 시간을 늘리세요.', prob: 72 },
      { text: '행동 직전의 불안 요소를 짧은 안심 문구로 해소하세요.', prob: 65 },
    ];
  }

  const trimToSummary = (raw: string, maxLen: number) => {
    const clean = raw.replace(/\s+/g, ' ').replace(/^[•\-\d.\s]+/, '').trim();
    if (clean.length <= maxLen) return clean;
    return clean.slice(0, maxLen).replace(/\s+\S*$/, '') + '…';
  };

  return [0, 1, 2].map((idx) => {
    const seg = segments[Math.min(idx + 1, segments.length - 1)] || segments[0];
    if (tone === 'concise') {
      return {
        text: trimToSummary(seg, 38),
        prob: baseProbs[idx],
      };
    }
    if (tone === 'friendly') {
      return {
        text: `${trimToSummary(seg, 34).replace(/다\.$/, '요.')}`,
        prob: baseProbs[idx] + 2,
      };
    }
    return {
      text: `지금 바로 확인: ${trimToSummary(seg, 32)}`,
      prob: baseProbs[idx] + 3,
    };
  });
}

function buildHeadlineFromText(text: string, tone: RewriteTone, presetId: string | null): string {
  if (presetId === 'preset-sample-1') {
    if (tone === 'concise') return '첫 30일 전 기능 무료 체험\n해지는 1클릭, 자동결제 전 알림';
    if (tone === 'friendly') return '부담 없이 한 달 먼저 써보세요\n결제 하루 전 꼭 알려드릴게요';
    return '지금 30일 무료 체험 시작하기\n언제든 3초 만에 해지 가능';
  }
  if (presetId === 'preset-sample-2') {
    if (tone === 'concise') return '핸드오프 60% 단축한 디자인 시스템\n목요일 오후 3시 라이브 공개';
    if (tone === 'friendly') return '디자인·개발 협업 시간 줄인 비결,\n이번 주 목요일 오후 3시에 만나요';
    return '목요일 3시 실무 웨비나 무료 신청\n당일 접속 링크 즉시 발송';
  }
  if (presetId === 'preset-sample-3') {
    if (tone === 'concise') return '월요일 새벽 2시~5시 서버 점검\n점검 전 수동 백업을 권장합니다';
    if (tone === 'friendly') return '더 빠른 동기화를 위해 새벽 2시에\n잠시 점검해요 · 미리 백업해 주세요';
    return '데이터 유실 방지 10초 수동 백업\n월요일 새벽 2시 점검 전 완료하기';
  }

  const firstSentence = splitIntoScannableSegments(text)[0] || text.trim();
  const compact = firstSentence.slice(0, 32).trim();
  if (tone === 'concise') {
    return `${compact}\n핵심 결론부터 바로 확인하세요`;
  }
  if (tone === 'friendly') {
    return `${compact}\n부담 없이 핵심만 쉽게 정리했어요`;
  }
  return `${compact}\n지금 바로 다음 단계를 실행하세요`;
}

function buildMicrocopy(tone: RewriteTone, presetId: string | null): string {
  if (presetId === 'preset-sample-1') {
    if (tone === 'concise') return '결제 24시간 전 알림 발송 · 위약금 없이 앱에서 즉시 해지 가능';
    if (tone === 'friendly') return '깜빡 잊고 결제될 걱정 마세요. 하루 전에 푸시로 먼저 챙겨드릴게요.';
    return '지금 체험해도 자동 결제 전 1초 해지 · 100% 무료 테스트';
  }
  if (presetId === 'preset-sample-2') {
    if (tone === 'concise') return '등록 완료 즉시 캘린더 초대장 발송 · 녹화본 다시보기 제공';
    if (tone === 'friendly') return '실시간 참석이 어려워도 신청만 해두시면 다시보기 링크를 보내드려요.';
    return '사전 등록자 한정 실무 템플릿 및 다시보기 링크 100% 제공';
  }
  if (presetId === 'preset-sample-3') {
    if (tone === 'concise') return '기존 저장 데이터는 안전하게 유지 · 백업 완료 시 즉시 확인 가능';
    if (tone === 'friendly') return '작성 중이던 메모는 그대로 안전하게 보관되니 안심하고 백업만 눌러주세요.';
    return '설정 → 수동 백업 버튼 한 번으로 오프라인 메모 즉시 보호';
  }

  if (tone === 'concise') return '추가 비용이나 복잡한 절차 없이 언제든 즉시 변경할 수 있습니다.';
  if (tone === 'friendly') return '혹시 망설여지시나요? 언제든 부담 없이 되돌릴 수 있으니 안심하세요.';
  return '10초 만에 바로 완료 · 진행 중 언제든지 취소 및 수정 가능';
}

function buildCtaLabel(tone: RewriteTone, presetId: string | null): string {
  if (presetId === 'preset-sample-1') {
    return tone === 'concise' ? '30일 무료 체험 시작' : tone === 'friendly' ? '부담 없이 한 달 써보기' : '지금 무료로 시작하기';
  }
  if (presetId === 'preset-sample-2') {
    return tone === 'concise' ? '웨비나 사전 등록' : tone === 'friendly' ? '목요일 라이브 자리 예약하기' : '무료 참가 신청하기';
  }
  if (presetId === 'preset-sample-3') {
    return tone === 'concise' ? '지금 수동 백업 실행' : tone === 'friendly' ? '내 메모 안전하게 백업하기' : '10초 백업 바로 완료하기';
  }
  return tone === 'concise' ? '핵심 액션 실행' : tone === 'friendly' ? '가볍게 시작해 보기' : '지금 바로 시작하기';
}

export function analyzeDraftLocally(
  rawText: string,
  options?: {
    id?: string;
    title?: string;
    presetId?: string | null;
    languageLabel?: string;
    sourceType?: WritingAnalysis['sourceType'];
    mediaAssetId?: string | null;
  }
): WritingAnalysis {
  const cleanText = rawText.trim();
  const charCount = cleanText.length;
  const presetId = options?.presetId ?? null;
  const segments = splitIntoScannableSegments(cleanText);

  const isSample1 = presetId === 'preset-sample-1';
  const baseReadBefore = isSample1 ? 28 : Math.max(18, Math.min(44, Math.round(52 - charCount / 14)));
  const baseScanBefore = isSample1 ? 34 : Math.max(24, Math.min(54, Math.round(60 - segments.length * 4 - charCount / 22)));
  const readTimeBeforeSec = isSample1 ? 45 : Math.max(14, Math.round(charCount / 6.8));
  const readTimeAfterSec = isSample1 ? 12 : Math.max(6, Math.round(readTimeBeforeSec * 0.28));

  const decayCurve = [84, 42, 19, 11, 8, 6];
  const gazeItems: GazeProbabilityItem[] = (segments.length > 0 ? segments : [cleanText]).map((seg, idx) => {
    const prob = isSample1 && idx < 4 ? decayCurve[idx] : Math.max(7, Math.round(86 * Math.pow(0.52, idx)));
    const density = Math.min(96, Math.max(12, Math.round(prob * 1.05)));
    return {
      id: `gaze-${idx + 1}`,
      orderIndex: idx + 1,
      text: seg,
      readProbability: prob,
      gazeDensity: density,
      isDropOffZone: idx >= 2,
      reason:
        idx === 0
          ? '초기 상단 좌측 F-패턴 고정 구간으로 주목도가 가장 높습니다.'
          : idx === 1
            ? '두 번째 문장부터 시선이 우측으로 흐르며 스캔 속도가 빨라집니다.'
            : idx === 2
              ? '3번째 줄 이후 문장 밀도가 높아져 모바일 독자 이탈이 급증합니다.'
              : '하단 단락은 시각적 앵커 없이 85% 이상 건너뛰는 구간입니다.',
    };
  });

  const makeVariant = (tone: RewriteTone, toneLabel: string, boost: number): RewriteVariant => ({
    tone,
    toneLabel,
    headline: buildHeadlineFromText(cleanText, tone, presetId),
    headlineProb: Math.min(97, 94 + (tone === 'action' ? 1 : 0)),
    bullets: buildBulletsFromText(cleanText, tone),
    microcopy: buildMicrocopy(tone, presetId),
    microcopyProb: 68 + (tone === 'friendly' ? 4 : 0),
    ctaLabel: buildCtaLabel(tone, presetId),
    readProbabilityAfter: Math.min(94, (isSample1 ? 86 : baseReadBefore + 54) + boost),
  });

  const diagnostics: DiagnosticItem[] = [
    {
      key: 'front_loaded',
      title: '두괄식 구조',
      description: '핵심 결론과 혜택을 첫 2줄에 우선 배치',
      applied: true,
      impactPoints: 18,
      tipText: '첫 문장에 숫자와 핵심 이익을 먼저 제시해 시선 이탈을 막습니다.',
    },
    {
      key: 'f_pattern',
      title: 'F-패턴 정렬',
      description: '좌측 수직 시선 축에 맞춰 불릿과 여백 분절',
      applied: true,
      impactPoints: 16,
      tipText: '긴 줄글을 3~4개의 짧은 스캔 블록으로 나누어 훑어보기를 돕습니다.',
    },
    {
      key: 'reassurance_microcopy',
      title: '안심 마이크로카피',
      description: '결제·신청·이탈 불안을 해소하는 보조 문구 추가',
      applied: true,
      impactPoints: 13,
      tipText: '행동 직전의 심리적 저항(비용, 해지, 시간 부담)을 1줄로 해소합니다.',
    },
    {
      key: 'clear_cta',
      title: '명확한 CTA',
      description: '모호한 안내 대신 단일 행동 동사 버튼 제공',
      applied: false,
      impactPoints: 11,
      tipText: '“자세히 보기” 대신 구체적 결과와 소요 시간이 드러나는 행동 문구를 적용하세요.',
    },
  ];

  const baseAfter = isSample1 ? 86 : Math.min(91, baseReadBefore + 54);
  const scanAfter = isSample1 ? 92 : Math.min(95, baseScanBefore + 56);

  return {
    id: options?.id ?? crypto.randomUUID(),
    title: options?.title ?? '모바일 콘텐츠 초안 분석',
    presetId,
    languageLabel: options?.languageLabel ?? (/[가-힣]/.test(cleanText) ? '한국어' : 'English'),
    rawText: cleanText,
    charCount,
    readProbBefore: baseReadBefore,
    readProbAfter: baseAfter,
    scanScoreBefore: baseScanBefore,
    scanScoreAfter: scanAfter,
    readTimeBeforeSec,
    readTimeAfterSec,
    dropOffWarningTitle: '3번째 줄 이후 이탈 위험 높음',
    dropOffWarningDetail:
      '줄바꿈과 불릿 없이 3줄 이상 이어지면 모바일 독자의 81%가 핵심 조건을 보지 않고 이탈합니다.',
    overviewInsight: '시각적 기준점이 없으면 모바일 독자 대부분이 첫 몇 줄 이후 읽기를 중단합니다.',
    gazeItems,
    rewrites: {
      concise: makeVariant('concise', '간결하게', 0),
      friendly: makeVariant('friendly', '친근하게', 2),
      action: makeVariant('action', '행동 강조', 4),
    },
    diagnostics,
    sourceType: options?.sourceType ?? 'preset',
    mediaAssetId: options?.mediaAssetId ?? null,
    updatedAt: new Date().toISOString(),
  };
}

export function applyDiagnosticToggle(
  analysis: WritingAnalysis,
  targetKey: DiagnosticKey
): WritingAnalysis {
  const nextDiagnostics = analysis.diagnostics.map((item) =>
    item.key === targetKey ? { ...item, applied: !item.applied } : item
  );

  const totalMaxImpact = nextDiagnostics.reduce((sum, item) => sum + item.impactPoints, 0);
  const appliedImpact = nextDiagnostics
    .filter((item) => item.applied)
    .reduce((sum, item) => sum + item.impactPoints, 0);

  const ratio = totalMaxImpact > 0 ? appliedImpact / totalMaxImpact : 0;

  const isSample1 = analysis.presetId === 'preset-sample-1';
  const maxScanGain = isSample1 ? 58 : 56;
  const maxProbGain = isSample1 ? 58 : 54;

  // Keep baseline around user's mockup when initial 3 are applied, and boost even higher or recalibrate cleanly
  const appliedCount = nextDiagnostics.filter((d) => d.applied).length;
  const nextScanAfter =
    isSample1 && appliedCount === 3 && !nextDiagnostics.find((d) => d.key === 'clear_cta')?.applied
      ? 92
      : Math.min(98, Math.round(analysis.scanScoreBefore + maxScanGain * Math.max(0.25, ratio + (appliedCount === 4 ? 0.08 : 0))));

  const nextProbAfter =
    isSample1 && appliedCount === 3 && !nextDiagnostics.find((d) => d.key === 'clear_cta')?.applied
      ? 86
      : Math.min(96, Math.round(analysis.readProbBefore + maxProbGain * Math.max(0.25, ratio + (appliedCount === 4 ? 0.07 : 0))));

  const nextReadTimeAfter = Math.max(
    8,
    Math.round(analysis.readTimeBeforeSec * (1 - 0.73 * Math.max(0.35, ratio)))
  );

  // Dynamically reflect applied diagnostics inside each rewrite variant
  const frontLoaded = nextDiagnostics.find((d) => d.key === 'front_loaded')?.applied ?? true;
  const fPattern = nextDiagnostics.find((d) => d.key === 'f_pattern')?.applied ?? true;
  const reassurance = nextDiagnostics.find((d) => d.key === 'reassurance_microcopy')?.applied ?? true;
  const clearCta = nextDiagnostics.find((d) => d.key === 'clear_cta')?.applied ?? false;

  const updatedRewrites = { ...analysis.rewrites };
  (['concise', 'friendly', 'action'] as RewriteTone[]).forEach((tone) => {
    const current = updatedRewrites[tone];
    updatedRewrites[tone] = {
      ...current,
      headlineProb: frontLoaded ? Math.min(97, 94 + (clearCta ? 2 : 0)) : 64,
      bullets: fPattern
        ? current.bullets
        : current.bullets.map((b, i) => ({
            ...b,
            prob: Math.max(32, b.prob - 24 - i * 4),
          })),
      microcopyProb: reassurance ? (tone === 'friendly' ? 72 : 68) + (clearCta ? 4 : 0) : 29,
      ctaLabel: clearCta
        ? `${buildCtaLabel(tone, analysis.presetId)} · 즉시 적용`
        : '자세히 알아보기',
      readProbabilityAfter: nextProbAfter,
    };
  });

  return {
    ...analysis,
    readProbAfter: nextProbAfter,
    scanScoreAfter: nextScanAfter,
    readTimeAfterSec: nextReadTimeAfter,
    diagnostics: nextDiagnostics,
    rewrites: updatedRewrites,
    updatedAt: new Date().toISOString(),
  };
}
