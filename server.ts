import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface HoldingInput {
  symbol: string;
  name: string;
  assetClass: string;
  price: number;
  marketValue: number;
  currentWeight: number;
  targetWeight: number;
  driftPct: number;
  unrealizedPnl: number;
  unrealizedPnlPct: number;
  status: string;
}

interface InsightsRequestBody {
  targetRiskProfile?: string;
  totalNav?: number;
  driftThreshold?: number;
  dustFilterUsd?: number;
  riskMandate?: {
    classification?: string;
    maxDrawdownLimit?: number;
    mandatoryCashReserveTarget?: number;
  };
  holdings?: HoldingInput[];
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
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
  app.use(express.json({ limit: '15mb' }));

  app.post('/api/rebalance/insights', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as InsightsRequestBody;
      const targetRiskProfile = body.targetRiskProfile?.trim() || 'Balanced All-Weather';
      const holdings = Array.isArray(body.holdings) ? body.holdings : [];
      const totalNav = Number(body.totalNav) || 0;
      const driftThreshold = Number(body.driftThreshold) || 7.5;
      const dustFilterUsd = Number(body.dustFilterUsd) || 500;

      if (holdings.length === 0 || totalNav <= 0) {
        res.status(400).json({
          error: 'Valid portfolio holdings and positive total NAV are required for analysis.',
        });
        return;
      }

      const ai = getGeminiClient();

      const holdingsDigest = holdings.map((h) => ({
        symbol: h.symbol,
        name: h.name,
        assetClass: h.assetClass,
        marketValueUsd: Number(h.marketValue.toFixed(2)),
        currentWeightPct: Number(h.currentWeight.toFixed(2)),
        currentTargetPct: Number(h.targetWeight.toFixed(2)),
        driftPct: Number(h.driftPct.toFixed(2)),
        unrealizedPnlUsd: Number(h.unrealizedPnl.toFixed(2)),
        unrealizedPnlPct: Number(h.unrealizedPnlPct.toFixed(2)),
        status: h.status,
      }));

      const prompt = [
        `Target Risk Profile: ${targetRiskProfile}`,
        `Total Portfolio NAV: $${totalNav.toFixed(2)} USD`,
        `Engine Drift Band: ±${driftThreshold.toFixed(1)}% | Dust Filter: $${dustFilterUsd}`,
        body.riskMandate
          ? `Current Mandate: ${body.riskMandate.classification ?? 'Standard'}, Max Drawdown Limit: ${body.riskMandate.maxDrawdownLimit ?? 15}%, Cash Reserve Target: ${body.riskMandate.mandatoryCashReserveTarget ?? 10}%`
          : '',
        `Current Holdings:\n${JSON.stringify(holdingsDigest, null, 2)}`,
        '',
        'Task: Analyze all holdings above against the selected Target Risk Profile. Provide optimal trade adjustments for every holding that should change (and key core positions) so the suggestedTargetWeight values across all returned holdings reflect an institutional, risk-aligned allocation. Ensure the suggestedTargetWeight sum across the full 12-asset portfolio stays balanced at 100%, respect the dust filter when deciding HOLD vs BUY/SELL, and recommend the best execution path (SOR, TWAP, or PAUSE).',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are the lead quantitative portfolio strategist inside an institutional rebalancing workstation. Analyze live asset weights, drift breaches, asset-class exposure (Equity, Crypto, Treasury / Yield, Commodity), and unrealized P&L to recommend precise, mathematically consistent trade adjustments tailored to the requested Target Risk Profile. Be concise, institutional, and concrete. Return all 12 portfolio symbols in the adjustments array so suggestedTargetWeight values sum cleanly to 100.0.',
          responseMimeType: 'application/json',
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.MEDIUM,
          },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              executiveSummary: {
                type: Type.STRING,
                description:
                  '2-3 concise sentences summarizing drift exposure, concentration risk, and positioning relative to the target risk profile.',
              },
              riskAlignmentScore: {
                type: Type.NUMBER,
                description:
                  'Integer score from 0 to 100 measuring how well the current portfolio aligns with the target risk profile.',
              },
              recommendedExecutionPath: {
                type: Type.STRING,
                description: 'One of SOR, TWAP, or PAUSE.',
              },
              executionRationale: {
                type: Type.STRING,
                description: 'Brief 1-sentence reason for choosing SOR, TWAP, or PAUSE.',
              },
              projectedRiskDelta: {
                type: Type.STRING,
                description:
                  'Short quantitative summary of expected risk/yield impact after adjustments (e.g. "-14% portfolio beta · +3.5% Treasury buffer").',
              },
              keyRisks: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2 to 3 concise institutional risk observations.',
              },
              adjustments: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    symbol: { type: Type.STRING },
                    action: {
                      type: Type.STRING,
                      description: 'BUY, SELL, or HOLD',
                    },
                    suggestedTargetWeight: {
                      type: Type.NUMBER,
                      description: 'Recommended target portfolio weight percentage (0-60).',
                    },
                    deltaUsd: {
                      type: Type.NUMBER,
                      description:
                        'Signed USD trade size needed from current market value to reach suggestedTargetWeight (positive = buy, negative = sell).',
                    },
                    priority: {
                      type: Type.STRING,
                      description: 'HIGH, MEDIUM, or LOW',
                    },
                    rationale: {
                      type: Type.STRING,
                      description: 'Concise 1-sentence quantitative rationale.',
                    },
                  },
                  required: [
                    'symbol',
                    'action',
                    'suggestedTargetWeight',
                    'deltaUsd',
                    'priority',
                    'rationale',
                  ],
                },
              },
            },
            required: [
              'executiveSummary',
              'riskAlignmentScore',
              'recommendedExecutionPath',
              'executionRationale',
              'projectedRiskDelta',
              'keyRisks',
              'adjustments',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini returned an empty response.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (error) {
      const errObj = error as { status?: number; message?: string };
      const message =
        errObj?.message || 'Unable to generate AI rebalance insights at this time.';
      const statusCode =
        typeof errObj?.status === 'number' && errObj.status >= 400 && errObj.status < 600
          ? errObj.status
          : 500;
      res.status(statusCode).json({ error: message });
    }
  });

  app.post('/api/market-sentiment', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as {
        watchedAssets?: {
          symbol: string;
          name: string;
          assetClass: string;
          price: number;
          change24h: number;
          currentWeight: number;
          status: string;
        }[];
        language?: 'en' | 'th';
      };

      const watchedAssets = Array.isArray(body.watchedAssets) ? body.watchedAssets : [];
      const language = body.language === 'th' ? 'th' : 'en';

      if (watchedAssets.length === 0) {
        res.status(400).json({ error: 'At least one watched asset is required.' });
        return;
      }

      const ai = getGeminiClient();

      const assetSnapshot = watchedAssets.map((a) => ({
        symbol: a.symbol,
        name: a.name,
        assetClass: a.assetClass,
        markPriceUsd: Number(a.price.toFixed(2)),
        change24hPct: Number(a.change24h.toFixed(2)),
        portfolioWeightPct: Number(a.currentWeight.toFixed(2)),
        driftStatus: a.status,
      }));

      const languageInstruction =
        language === 'th'
          ? 'Write dailySummary and each asset catalyst in natural, concise institutional Thai financial language.'
          : 'Write dailySummary and each asset catalyst in crisp institutional English.';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analyze daily market sentiment trends for the user's top-watched portfolio assets:\n${JSON.stringify(
          assetSnapshot,
          null,
          2
        )}`,
        config: {
          systemInstruction: `You are an institutional market intelligence desk analyst. Synthesize daily market sentiment, cross-asset momentum, and positioning tone for the user's watched assets using their live 24h price change, asset class, and drift status. Return one entry in the assets array for every input symbol in the exact same order. ${languageInstruction}`,
          responseMimeType: 'application/json',
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallRegime: {
                type: Type.STRING,
                description: 'One of BULLISH, NEUTRAL, CAUTIOUS, or RISK-OFF.',
              },
              compositeScore: {
                type: Type.NUMBER,
                description: 'Overall sentiment score from 0 (extreme fear) to 100 (extreme greed).',
              },
              dailySummary: {
                type: Type.STRING,
                description: '2 concise sentences summarizing today’s cross-asset sentiment trends.',
              },
              assets: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    symbol: { type: Type.STRING },
                    sentiment: {
                      type: Type.STRING,
                      description: 'BULLISH, NEUTRAL, or BEARISH',
                    },
                    score: {
                      type: Type.NUMBER,
                      description: 'Asset sentiment score 0-100',
                    },
                    trend24h: {
                      type: Type.STRING,
                      description: 'IMPROVING, STEADY, or COOLING',
                    },
                    catalyst: {
                      type: Type.STRING,
                      description: 'Concise 6-10 word daily sentiment driver.',
                    },
                    hourlyTrend: {
                      type: Type.ARRAY,
                      items: { type: Type.NUMBER },
                      description:
                        '6 integer sentiment points (0-100) showing intraday progression toward the current score.',
                    },
                  },
                  required: ['symbol', 'sentiment', 'score', 'trend24h', 'catalyst', 'hourlyTrend'],
                },
              },
            },
            required: ['overallRegime', 'compositeScore', 'dailySummary', 'assets'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini returned an empty sentiment response.' });
        return;
      }

      res.json(JSON.parse(rawText));
    } catch (error) {
      const errObj = error as { status?: number; message?: string };
      const message = errObj?.message || 'Unable to generate market sentiment summary.';
      const statusCode =
        typeof errObj?.status === 'number' && errObj.status >= 400 && errObj.status < 600
          ? errObj.status
          : 500;
      res.status(statusCode).json({ error: message });
    }
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as {
        messages?: { role: 'user' | 'model'; text: string }[];
        persona?: 'quant-strategist' | 'risk-officer' | 'execution-desk';
        speedMode?: 'balanced' | 'fast';
        language?: 'en' | 'th';
        portfolioContext?: {
          totalNav?: number;
          unrealizedPnlTotal?: number;
          aggregateDriftScore?: number;
          breachCount?: number;
          driftThreshold?: number;
          topHoldings?: { symbol: string; currentWeight: number; targetWeight: number; status: string }[];
        };
      };

      const messages = Array.isArray(body.messages) ? body.messages : [];
      if (messages.length === 0) {
        res.status(400).json({ error: 'At least one user message is required.' });
        return;
      }

      const latest = messages[messages.length - 1];
      if (!latest || latest.role !== 'user' || !latest.text.trim()) {
        res.status(400).json({ error: 'The latest chat message must be non-empty from the user.' });
        return;
      }

      const history = messages.slice(0, -1).map((m) => ({
        role: m.role === 'model' ? ('model' as const) : ('user' as const),
        parts: [{ text: m.text }],
      }));

      const persona = body.persona ?? 'quant-strategist';
      const speedMode = body.speedMode ?? 'balanced';
      const model = speedMode === 'fast' ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen';

      const roleInstructions: Record<string, string> = {
        'quant-strategist':
          'You are the Senior Quantitative Portfolio Strategist for APEX QUANT. Focus on factor tilts, asset allocation alpha, drift bands, and cross-asset correlations.',
        'risk-officer':
          'You are the Chief Risk Officer (CRO) advisor for APEX QUANT. Focus on tail-risk protection, drawdown limits, cash reserve floors, VaR, and stress testing.',
        'execution-desk':
          'You are the Algorithmic Execution & Tax Desk Lead for APEX QUANT. Focus on SOR vs 4-Round TWAP slicing, Flashbots MEV protection, slippage minimization, and HIFO tax-loss harvesting.',
      };

      const ctxSnapshot = body.portfolioContext
        ? `\nLive Portfolio Context: NAV=$${Number(body.portfolioContext.totalNav ?? 0).toFixed(
            2
          )}, UnrealizedPnL=$${Number(body.portfolioContext.unrealizedPnlTotal ?? 0).toFixed(
            2
          )}, DriftScore=${body.portfolioContext.aggregateDriftScore ?? 0}%, Breaches=${
            body.portfolioContext.breachCount ?? 0
          }, Tolerance=±${body.portfolioContext.driftThreshold ?? 7.5}%, CoreSleeves=${JSON.stringify(
            body.portfolioContext.topHoldings ?? []
          )}`
        : '';

      const langInstruction =
        body.language === 'th'
          ? 'Respond in clear, professional institutional Thai (unless the user explicitly writes in English).'
          : 'Respond in crisp, concise institutional English (unless the user writes in another language).';

      const systemInstruction = `${
        roleInstructions[persona] ?? roleInstructions['quant-strategist']
      } Keep answers structured, concise, and actionable.${ctxSnapshot}\n${langInstruction}`;

      const ai = getGeminiClient();
      const chat = ai.chats.create({
        model,
        history,
        config: {
          systemInstruction,
        },
      });

      const response = await chat.sendMessage({ message: latest.text });
      const reply = (response.text ?? '').trim();
      if (!reply) {
        res.status(502).json({ error: 'Gemini returned an empty chat reply.' });
        return;
      }

      res.json({ reply, modelUsed: model });
    } catch (error) {
      const errObj = error as { status?: number; message?: string };
      const message = errObj?.message || 'Unable to complete Gemini chat request.';
      const statusCode =
        typeof errObj?.status === 'number' && errObj.status >= 400 && errObj.status < 600
          ? errObj.status
          : 500;
      res.status(statusCode).json({ error: message });
    }
  });

  app.post('/api/transcribe', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as {
        audioBase64?: string;
        mimeType?: string;
        language?: 'en' | 'th';
      };

      const rawBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64.trim() : '';
      const rawMime = typeof body.mimeType === 'string' ? body.mimeType.trim() : '';
      const cleanMimeType = rawMime.split(';')[0]?.trim() || 'audio/webm';

      if (!rawBase64) {
        res.status(400).json({ error: 'Recorded audio payload is required.' });
        return;
      }

      if (!cleanMimeType.startsWith('audio/')) {
        res.status(400).json({ error: 'Invalid audio MIME type.' });
        return;
      }

      const ai = getGeminiClient();

      const audioPart = {
        inlineData: {
          mimeType: cleanMimeType,
          data: rawBase64,
        },
      };

      const promptText =
        body.language === 'th'
          ? 'Transcribe the spoken audio accurately into plain text. Preserve financial tickers (e.g. NVDA, BTC, ETH, SPY, SOL) and numbers accurately. Return only the transcription text.'
          : 'Transcribe the spoken audio accurately into plain text. Preserve financial tickers (e.g. NVDA, BTC, ETH, SPY, SOL) and numbers accurately. Return only the transcription text.';

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: { parts: [audioPart, { text: promptText }] },
      });

      const transcript = (response.text ?? '').trim();
      if (!transcript) {
        res.status(502).json({
          error: 'No speech was detected or Gemini returned an empty transcription.',
        });
        return;
      }

      res.json({ transcript, modelUsed: 'gemini-3.5-transcribe' });
    } catch (error) {
      const errObj = error as { status?: number; message?: string };
      const message = errObj?.message || 'Unable to transcribe audio with Gemini.';
      const statusCode =
        typeof errObj?.status === 'number' && errObj.status >= 400 && errObj.status < 600
          ? errObj.status
          : 500;
      res.status(statusCode).json({ error: message });
    }
  });

  const GLOBAL_INDICES = [
    {
      code: 'SPX',
      name: 'S&P 500',
      region: 'US',
      query: '"S&P 500" stock index market',
      hl: 'en-US',
      gl: 'US',
      ceid: 'US:en',
    },
    {
      code: 'NDX',
      name: 'NASDAQ 100',
      region: 'US',
      query: '"Nasdaq 100" OR "Nasdaq Composite" market',
      hl: 'en-US',
      gl: 'US',
      ceid: 'US:en',
    },
    {
      code: 'UKX',
      name: 'FTSE 100',
      region: 'UK',
      query: '"FTSE 100" London stocks market',
      hl: 'en-GB',
      gl: 'GB',
      ceid: 'GB:en',
    },
    {
      code: 'NKY',
      name: 'Nikkei 225',
      region: 'JP',
      query: '"Nikkei 225" Tokyo stocks market',
      hl: 'en-US',
      gl: 'US',
      ceid: 'US:en',
    },
    {
      code: 'HSI',
      name: 'Hang Seng',
      region: 'HK',
      query: '"Hang Seng" Hong Kong stocks market',
      hl: 'en-US',
      gl: 'US',
      ceid: 'US:en',
    },
  ] as const;

  interface GlobalNewsHeadline {
    id: string;
    indexCode: string;
    indexName: string;
    region: string;
    title: string;
    source: string;
    publishedAt: string;
    url: string;
  }

  let newsCache: {
    timestamp: number;
    payload: {
      fetchedAt: string;
      indices: { code: string; name: string; region: string; count: number }[];
      headlines: GlobalNewsHeadline[];
    };
  } | null = null;

  const decodeXmlEntities = (str: string): string =>
    str
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&#39;/g, "'")
      .replace(/&#x27;/g, "'")
      .trim();

  const extractTag = (block: string, tag: string): string => {
    const match = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i'));
    return match ? decodeXmlEntities(match[1]) : '';
  };

  app.get('/api/market-news', async (req: Request, res: Response) => {
    try {
      const forceRefresh = req.query.refresh === '1';
      const nowMs = Date.now();
      if (!forceRefresh && newsCache && nowMs - newsCache.timestamp < 60_000) {
        res.json(newsCache.payload);
        return;
      }

      const results = await Promise.allSettled(
        GLOBAL_INDICES.map(async (idx) => {
          const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(
            idx.query
          )}&hl=${idx.hl}&gl=${idx.gl}&ceid=${idx.ceid}`;

          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 7000);
          try {
            const resp = await fetch(rssUrl, {
              signal: controller.signal,
              headers: {
                'User-Agent': 'ApexQuantWorkstation/1.0',
              },
            });
            if (!resp.ok) {
              throw new Error(`RSS HTTP ${resp.status} for ${idx.code}`);
            }
            const xml = await resp.text();
            const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/gi) ?? [];

            const parsed: GlobalNewsHeadline[] = [];
            for (const itemXml of itemMatches.slice(0, 3)) {
              const rawTitle = extractTag(itemXml, 'title');
              const url = extractTag(itemXml, 'link');
              const pubDate = extractTag(itemXml, 'pubDate');
              const sourceTag = extractTag(itemXml, 'source');

              if (!rawTitle || !url) continue;

              // Google News titles typically end with " - Publisher Name"
              let cleanTitle = rawTitle;
              let source = sourceTag;
              const splitIdx = rawTitle.lastIndexOf(' - ');
              if (splitIdx > 12) {
                cleanTitle = rawTitle.slice(0, splitIdx).trim();
                if (!source) {
                  source = rawTitle.slice(splitIdx + 3).trim();
                }
              }

              parsed.push({
                id: `${idx.code}-${parsed.length}-${Buffer.from(url).toString('base64').slice(0, 10)}`,
                indexCode: idx.code,
                indexName: idx.name,
                region: idx.region,
                title: cleanTitle,
                source: source || 'Market Wire',
                publishedAt: pubDate || new Date().toISOString(),
                url,
              });
            }
            return { idx, items: parsed };
          } finally {
            clearTimeout(timeoutId);
          }
        })
      );

      const allHeadlines: GlobalNewsHeadline[] = [];
      const indexSummaries: { code: string; name: string; region: string; count: number }[] = [];

      for (let i = 0; i < GLOBAL_INDICES.length; i++) {
        const idx = GLOBAL_INDICES[i];
        const r = results[i];
        if (r.status === 'fulfilled') {
          allHeadlines.push(...r.value.items);
          indexSummaries.push({
            code: idx.code,
            name: idx.name,
            region: idx.region,
            count: r.value.items.length,
          });
        } else {
          indexSummaries.push({
            code: idx.code,
            name: idx.name,
            region: idx.region,
            count: 0,
          });
        }
      }

      if (allHeadlines.length === 0) {
        res.status(502).json({
          error: 'Unable to retrieve live global index headlines from upstream news feeds.',
        });
        return;
      }

      // Sort newest headlines first while keeping broad index coverage
      allHeadlines.sort((a, b) => {
        const ta = Date.parse(a.publishedAt) || 0;
        const tb = Date.parse(b.publishedAt) || 0;
        return tb - ta;
      });

      const payload = {
        fetchedAt: new Date().toISOString(),
        indices: indexSummaries,
        headlines: allHeadlines,
      };
      newsCache = { timestamp: nowMs, payload };
      res.json(payload);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Unable to load global market news feed.';
      res.status(500).json({ error: msg });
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
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Apex Quant server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
