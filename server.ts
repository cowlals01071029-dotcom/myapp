import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.post('/api/ocr', async (req, res) => {
    try {
      const { imageBase64, mimeType } = req.body as {
        imageBase64?: string;
        mimeType?: string;
      };

      if (!imageBase64 || typeof imageBase64 !== 'string') {
        res.status(400).json({ error: '이미지 데이터가 전달되지 않았습니다.' });
        return;
      }

      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY가 설정되어 있지 않아 AI OCR을 실행할 수 없습니다. 직접 텍스트를 입력해 주세요.',
          code: 'MISSING_API_KEY',
        });
        return;
      }

      const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');
      const resolvedMime = mimeType && mimeType.startsWith('image/') ? mimeType : 'image/jpeg';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: resolvedMime,
                data: cleanBase64,
              },
            },
            {
              text:
                '이 이미지에 보이는 모든 텍스트를 읽고 한국어/영어 원문 그대로 정확하게 추출하세요. ' +
                '문단과 줄바꿈을 자연스럽게 유지하고, 광고/안내문/메모/문서 속 핵심 문장을 빠짐없이 정리하세요. ' +
                '텍스트가 전혀 보이지 않으면 extractedText를 빈 문자열로 반환하세요.',
            },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              extractedText: {
                type: Type.STRING,
                description: '이미지에서 추출한 전체 텍스트. 문단 구분 포함.',
              },
              detectedLanguage: {
                type: Type.STRING,
                description: '감지된 주요 언어 (예: 한국어, English, 혼합)',
              },
              confidence: {
                type: Type.INTEGER,
                description: '추출 신뢰도 0-100',
              },
            },
            required: ['extractedText', 'detectedLanguage', 'confidence'],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw) as {
        extractedText?: string;
        detectedLanguage?: string;
        confidence?: number;
      };

      res.json({
        extractedText: (parsed.extractedText ?? '').trim(),
        detectedLanguage: parsed.detectedLanguage ?? '한국어',
        confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 88,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : '이미지 텍스트 추출 중 오류가 발생했습니다.';
      res.status(502).json({
        error: message,
        code: 'OCR_FAILED',
      });
    }
  });

  app.post('/api/analyze', async (req, res) => {
    try {
      const { text } = req.body as { text?: string };
      if (!text || typeof text !== 'string' || text.trim().length < 5) {
        res.status(400).json({ error: '분석할 텍스트를 5자 이상 입력해 주세요.' });
        return;
      }

      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY가 설정되어 있지 않습니다.',
          code: 'MISSING_API_KEY',
        });
        return;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents:
          '당신은 모바일 UX 라이팅 및 F-패턴 시선 추적 전문가입니다. 아래 한국어(또는 영문) 초안을 분석하여 ' +
          '모바일 독자의 완독 확률, 문단별 시선 확률, 3가지 톤별 스캔 구조 재작성, 4가지 라이팅 기법 진단을 JSON으로 생성하세요.\n\n' +
          `[원본 초안]\n${text.trim()}`,
        config: {
          systemInstruction:
            '모든 출력은 자연스럽고 설득력 있는 한국어 디지털 라이팅 전문가 톤으로 작성하세요. ' +
            '문단별 readProbability는 상단에서 하단으로 갈수록 F-패턴 감쇠를 현실적으로 반영하세요.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              languageLabel: { type: Type.STRING },
              readProbBefore: { type: Type.INTEGER },
              readProbAfter: { type: Type.INTEGER },
              scanScoreBefore: { type: Type.INTEGER },
              scanScoreAfter: { type: Type.INTEGER },
              readTimeBeforeSec: { type: Type.INTEGER },
              readTimeAfterSec: { type: Type.INTEGER },
              dropOffWarningTitle: { type: Type.STRING },
              dropOffWarningDetail: { type: Type.STRING },
              overviewInsight: { type: Type.STRING },
              gazeItems: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    orderIndex: { type: Type.INTEGER },
                    text: { type: Type.STRING },
                    readProbability: { type: Type.INTEGER },
                    gazeDensity: { type: Type.INTEGER },
                    isDropOffZone: { type: Type.BOOLEAN },
                    reason: { type: Type.STRING },
                  },
                  required: ['orderIndex', 'text', 'readProbability', 'gazeDensity', 'isDropOffZone', 'reason'],
                },
              },
              rewrites: {
                type: Type.OBJECT,
                properties: {
                  concise: {
                    type: Type.OBJECT,
                    properties: {
                      headline: { type: Type.STRING },
                      headlineProb: { type: Type.INTEGER },
                      bullets: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            text: { type: Type.STRING },
                            prob: { type: Type.INTEGER },
                          },
                          required: ['text', 'prob'],
                        },
                      },
                      microcopy: { type: Type.STRING },
                      microcopyProb: { type: Type.INTEGER },
                      ctaLabel: { type: Type.STRING },
                      readProbabilityAfter: { type: Type.INTEGER },
                    },
                    required: ['headline', 'headlineProb', 'bullets', 'microcopy', 'microcopyProb', 'ctaLabel', 'readProbabilityAfter'],
                  },
                  friendly: {
                    type: Type.OBJECT,
                    properties: {
                      headline: { type: Type.STRING },
                      headlineProb: { type: Type.INTEGER },
                      bullets: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            text: { type: Type.STRING },
                            prob: { type: Type.INTEGER },
                          },
                          required: ['text', 'prob'],
                        },
                      },
                      microcopy: { type: Type.STRING },
                      microcopyProb: { type: Type.INTEGER },
                      ctaLabel: { type: Type.STRING },
                      readProbabilityAfter: { type: Type.INTEGER },
                    },
                    required: ['headline', 'headlineProb', 'bullets', 'microcopy', 'microcopyProb', 'ctaLabel', 'readProbabilityAfter'],
                  },
                  action: {
                    type: Type.OBJECT,
                    properties: {
                      headline: { type: Type.STRING },
                      headlineProb: { type: Type.INTEGER },
                      bullets: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            text: { type: Type.STRING },
                            prob: { type: Type.INTEGER },
                          },
                          required: ['text', 'prob'],
                        },
                      },
                      microcopy: { type: Type.STRING },
                      microcopyProb: { type: Type.INTEGER },
                      ctaLabel: { type: Type.STRING },
                      readProbabilityAfter: { type: Type.INTEGER },
                    },
                    required: ['headline', 'headlineProb', 'bullets', 'microcopy', 'microcopyProb', 'ctaLabel', 'readProbabilityAfter'],
                  },
                },
                required: ['concise', 'friendly', 'action'],
              },
              diagnostics: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    key: { type: Type.STRING },
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    applied: { type: Type.BOOLEAN },
                    impactPoints: { type: Type.INTEGER },
                    tipText: { type: Type.STRING },
                  },
                  required: ['key', 'title', 'description', 'applied', 'impactPoints', 'tipText'],
                },
              },
            },
            required: [
              'languageLabel',
              'readProbBefore',
              'readProbAfter',
              'scanScoreBefore',
              'scanScoreAfter',
              'readTimeBeforeSec',
              'readTimeAfterSec',
              'dropOffWarningTitle',
              'dropOffWarningDetail',
              'overviewInsight',
              'gazeItems',
              'rewrites',
              'diagnostics',
            ],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw);
      res.json(parsed);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'AI 분석 중 오류가 발생했습니다.';
      res.status(502).json({ error: message, code: 'ANALYZE_FAILED' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Not Found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SCAN LAB server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
