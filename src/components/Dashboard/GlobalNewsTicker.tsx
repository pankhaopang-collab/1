import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Globe,
  RefreshCw,
  Pause,
  Play,
  ExternalLink,
  AlertTriangle,
  Newspaper,
  Sparkles,
  X,
} from 'lucide-react';
import { useWorkstation } from '../../context/WorkstationContext';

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

interface IndexSummary {
  code: string;
  name: string;
  region: string;
  count: number;
}

interface MarketNewsResponse {
  fetchedAt: string;
  indices: IndexSummary[];
  headlines: GlobalNewsHeadline[];
}

const INDEX_BADGE_COLORS: Record<string, string> = {
  SPX: 'bg-primary/15 text-primary border-primary/30',
  NDX: 'bg-secondary/15 text-secondary border-secondary/30',
  UKX: 'bg-primary-fixed/15 text-primary-fixed border-primary-fixed/30',
  NKY: 'bg-tertiary/15 text-tertiary border-tertiary/30',
  HSI: 'bg-surface-container-highest text-on-surface border-outline-variant/40',
};

function formatRelativeAge(isoOrRssDate: string, isThai: boolean): string {
  const ts = Date.parse(isoOrRssDate);
  if (Number.isNaN(ts)) return isThai ? 'ล่าสุด' : 'Live';
  const diffMin = Math.max(1, Math.floor((Date.now() - ts) / 60_000));
  if (diffMin < 60) return isThai ? `${diffMin} นาทีที่แล้ว` : `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return isThai ? `${diffHr} ชม.ที่แล้ว` : `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return isThai ? `${diffDays} วันที่แล้ว` : `${diffDays}d ago`;
}

export const GlobalNewsTicker: React.FC = () => {
  const { language, setDeskChatOpen, setChatInputDraft } = useWorkstation();
  const isThai = language === 'th';

  const [data, setData] = useState<MarketNewsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<string>('ALL');
  const [activeHeadline, setActiveHeadline] = useState<GlobalNewsHeadline | null>(null);

  const fetchNews = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/market-news${forceRefresh ? '?refresh=1' : ''}`);
      const payload = (await res.json()) as MarketNewsResponse & { error?: string };
      if (!res.ok) {
        throw new Error(payload?.error || `News feed failed (${res.status})`);
      }
      setData(payload);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to reach live global market news feed.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchNews(false);
    const interval = window.setInterval(() => {
      void fetchNews(true);
    }, 90_000);
    return () => window.clearInterval(interval);
  }, [fetchNews]);

  const visibleHeadlines = useMemo(() => {
    const list = data?.headlines ?? [];
    if (selectedIndex === 'ALL') return list;
    return list.filter((item) => item.indexCode === selectedIndex);
  }, [data, selectedIndex]);

  const lastUpdatedLabel = useMemo(() => {
    if (!data?.fetchedAt) return '--:--:--';
    const d = new Date(data.fetchedAt);
    return d.toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }, [data]);

  const askDeskAiAboutHeadline = (headline: GlobalNewsHeadline) => {
    const prompt = isThai
      ? `ช่วยประเมินผลกระทบต่อพอร์ตของเราจากข่าว ${headline.indexName} (${headline.indexCode}): "${headline.title}" (${headline.source})`
      : `Analyze how this ${headline.indexName} (${headline.indexCode}) headline impacts our portfolio risk & drift: "${headline.title}" (${headline.source})`;
    setChatInputDraft(prompt);
    setDeskChatOpen(true);
  };

  return (
    <section
      aria-label={isThai ? 'แถบข่าวตลาดโลกเรียลไทม์ 5 ดัชนีหลัก' : 'Real-Time Global Indices News Ticker'}
      className="w-full bg-surface-container-low rounded-xl border border-outline-variant/20 shadow-lg overflow-hidden flex flex-col"
    >
      {/* Top Control & Index Filter Strip */}
      <div className="px-4 py-2 bg-surface-container-lowest/90 border-b border-outline-variant/15 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
            <Globe className="w-3.5 h-3.5 text-primary" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface">
              {isThai ? 'ข่าวดัชนีตลาดโลกสด' : 'Global Indices Wire'}
            </span>
          </div>

          <div className="h-3.5 w-px bg-outline-variant/30 hidden sm:block" />

          {/* Top 5 Global Indices Filter Pills */}
          <div className="flex items-center gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={() => setSelectedIndex('ALL')}
              className={`px-2 py-0.5 rounded text-[10.5px] font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                selectedIndex === 'ALL'
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {isThai ? 'ทั้งหมด (5)' : 'ALL (5)'}
            </button>
            {(
              data?.indices ?? [
                { code: 'SPX', name: 'S&P 500', region: 'US', count: 0 },
                { code: 'NDX', name: 'NASDAQ 100', region: 'US', count: 0 },
                { code: 'UKX', name: 'FTSE 100', region: 'UK', count: 0 },
                { code: 'NKY', name: 'Nikkei 225', region: 'JP', count: 0 },
                { code: 'HSI', name: 'Hang Seng', region: 'HK', count: 0 },
              ]
            ).map((idx) => (
              <button
                key={idx.code}
                type="button"
                onClick={() => setSelectedIndex(idx.code)}
                className={`px-2 py-0.5 rounded text-[10.5px] font-mono transition-colors cursor-pointer whitespace-nowrap ${
                  selectedIndex === idx.code
                    ? 'bg-surface-container-high text-primary font-bold border border-primary/40'
                    : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {idx.name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden md:inline text-[10px] font-mono text-outline tabular-nums">
            {isThai ? 'อัปเดต' : 'SYNC'} {lastUpdatedLabel}
          </span>
          <button
            type="button"
            onClick={() => setIsPaused((prev) => !prev)}
            title={isPaused ? 'Resume ticker scroll' : 'Pause ticker scroll'}
            aria-label={isPaused ? 'Resume ticker scroll' : 'Pause ticker scroll'}
            className="p-1.5 rounded bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void fetchNews(true)}
            title={isThai ? 'รีเฟรชข่าวตลาดโลก' : 'Refresh live headlines'}
            aria-label="Refresh live headlines"
            className="p-1.5 rounded bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-primary transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-primary' : ''}`} />
          </button>
        </div>
      </div>

      {/* Scrolling Ticker Tape */}
      <div className="relative h-11 flex items-center bg-surface-container/60 news-ticker-viewport overflow-hidden">
        {errorMsg ? (
          <div className="w-full px-4 flex items-center justify-between gap-3 text-[12px] text-error">
            <div className="flex items-center gap-2 truncate">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span className="truncate">{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => void fetchNews(true)}
              className="px-2.5 py-1 rounded bg-error/15 hover:bg-error/25 text-error text-[11px] font-semibold cursor-pointer shrink-0"
            >
              {isThai ? 'ลองใหม่' : 'Retry'}
            </button>
          </div>
        ) : visibleHeadlines.length === 0 ? (
          <div className="w-full px-4 flex items-center gap-2 text-[12px] text-outline">
            <Newspaper className="w-4 h-4 text-primary animate-pulse" />
            <span>
              {loading
                ? isThai
                  ? 'กำลังดึงข่าวดัชนี S&P 500, NASDAQ 100, FTSE 100, Nikkei 225 และ Hang Seng...'
                  : 'Streaming live headlines for S&P 500, NASDAQ 100, FTSE 100, Nikkei 225, and Hang Seng...'
                : isThai
                ? 'ไม่พบข่าวสำหรับดัชนีที่เลือก'
                : 'No headlines available for the selected index.'}
            </span>
          </div>
        ) : (
          <div
            className="flex items-center w-max animate-news-marquee"
            style={{ animationPlayState: isPaused ? 'paused' : 'running' }}
          >
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-center gap-6 pr-6">
                {visibleHeadlines.map((item) => {
                  const badgeStyle =
                    INDEX_BADGE_COLORS[item.indexCode] ??
                    'bg-surface-container-highest text-on-surface border-outline-variant/30';
                  return (
                    <button
                      key={`${dup}-${item.id}`}
                      type="button"
                      onClick={() => setActiveHeadline(item)}
                      className="flex items-center gap-2.5 py-1 px-2 rounded-lg hover:bg-surface-container-high/80 transition-colors cursor-pointer shrink-0 group"
                    >
                      <span
                        className={`px-1.5 py-0.5 rounded border text-[9.5px] font-mono font-bold tracking-wide ${badgeStyle}`}
                      >
                        {item.indexName}
                      </span>
                      <span className="text-[12px] font-medium text-on-surface group-hover:text-primary transition-colors max-w-[440px] truncate">
                        {item.title}
                      </span>
                      <span className="text-[10.5px] font-mono text-outline shrink-0">
                        {item.source} · {formatRelativeAge(item.publishedAt, isThai)}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Selected Headline Inspector Bar (opens inline on click) */}
      {activeHeadline && (
        <div className="px-4 py-2.5 bg-surface-container-lowest border-t border-outline-variant/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <span
              className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold shrink-0 ${
                INDEX_BADGE_COLORS[activeHeadline.indexCode] ??
                'bg-primary/15 text-primary border-primary/30'
              }`}
            >
              {activeHeadline.indexName} ({activeHeadline.region})
            </span>
            <div className="flex flex-col min-w-0">
              <span className="text-[12.5px] font-semibold text-on-surface leading-snug">
                {activeHeadline.title}
              </span>
              <span className="text-[10.5px] font-mono text-outline">
                {activeHeadline.source} · {formatRelativeAge(activeHeadline.publishedAt, isThai)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => askDeskAiAboutHeadline(activeHeadline)}
              className="px-2.5 py-1 rounded-lg bg-primary/15 hover:bg-primary/25 text-primary text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              <span>{isThai ? 'วิเคราะห์กับ AI' : 'Ask Desk AI'}</span>
            </button>
            <a
              href={activeHeadline.url}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1 rounded-lg bg-surface-container-high hover:bg-surface-bright text-on-surface text-[11px] font-medium flex items-center gap-1"
            >
              <span>{isThai ? 'อ่านข่าวเต็ม' : 'Read Source'}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={() => setActiveHeadline(null)}
              aria-label="Close headline details"
              className="p-1 rounded text-outline hover:text-on-surface cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
