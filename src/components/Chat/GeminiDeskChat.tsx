import React, { useEffect, useRef, useState } from 'react';
import {
  MessageSquareText,
  Send,
  X,
  RotateCcw,
  Sparkles,
  Zap,
  Bot,
  User,
  AlertTriangle,
  Mic,
  Square,
  Loader2,
} from 'lucide-react';
import { useWorkstation } from '../../context/WorkstationContext';
import { useAudioTranscriber } from '../../hooks/useAudioTranscriber';

type ChatPersona = 'quant-strategist' | 'risk-officer' | 'execution-desk';
type SpeedMode = 'balanced' | 'fast';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  modelUsed?: string;
}

const PERSONA_OPTIONS: {
  id: ChatPersona;
  enLabel: string;
  thLabel: string;
  enGreeting: string;
  thGreeting: string;
}[] = [
  {
    id: 'quant-strategist',
    enLabel: 'Quant Strategist',
    thLabel: 'นักกลยุทธ์ Quant',
    enGreeting:
      'Quant Strategist online. Ask about portfolio drift, factor concentration, or allocation targets.',
    thGreeting:
      'นักกลยุทธ์ Quant พร้อมให้บริการ ถามเรื่องค่าเบี่ยงเบนพอร์ต การกระจายความเสี่ยง หรือสัดส่วนเป้าหมายได้เลย',
  },
  {
    id: 'risk-officer',
    enLabel: 'Risk Officer',
    thLabel: 'เจ้าหน้าที่บริหารความเสี่ยง',
    enGreeting:
      'CRO Risk Desk online. Ask about tail-risk drawdowns, hedging triggers, or cash reserve floors.',
    thGreeting:
      'ฝ่ายบริหารความเสี่ยง CRO พร้อมให้บริการ ถามเรื่อง Drawdown การป้องกันความเสี่ยง หรือเงินสำรองได้เลย',
  },
  {
    id: 'execution-desk',
    enLabel: 'Execution Desk',
    thLabel: 'โต๊ะส่งคำสั่งเทรด',
    enGreeting:
      'Execution Desk online. Ask about SOR vs 4-Round TWAP routing, MEV protection, or HIFO tax harvesting.',
    thGreeting:
      'โต๊ะส่งคำสั่งพร้อมให้บริการ ถามเรื่องการส่งคำสั่ง SOR เทียบกับ TWAP การป้องกัน MEV หรือภาษี HIFO ได้เลย',
  },
];

export const GeminiDeskChat: React.FC = () => {
  const {
    holdings,
    totalNav,
    unrealizedPnlTotal,
    aggregateDriftScore,
    breachCount,
    driftThreshold,
    language,
    deskChatOpen: isOpen,
    setDeskChatOpen: setIsOpen,
    chatInputDraft,
    setChatInputDraft,
  } = useWorkstation();

  const [persona, setPersona] = useState<ChatPersona>('quant-strategist');
  const [speedMode, setSpeedMode] = useState<SpeedMode>('balanced');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const threadEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const {
    status: micStatus,
    elapsedSec: micElapsedSec,
    error: micError,
    setError: setMicError,
    toggleRecording,
  } = useAudioTranscriber({
    language,
    onTranscribed: (transcript) => {
      setInput((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
      setTimeout(() => inputRef.current?.focus(), 20);
    },
  });

  const isThai = language === 'th';
  const activePersonaMeta = PERSONA_OPTIONS.find((p) => p.id === persona) ?? PERSONA_OPTIONS[0];

  useEffect(() => {
    if (chatInputDraft) {
      setInput((prev) => (prev.trim() ? `${prev.trim()} ${chatInputDraft}` : chatInputDraft));
      setChatInputDraft('');
    }
  }, [chatInputDraft, setChatInputDraft]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending, isOpen]);

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || isSending) return;

    const now = new Date();
    const ts = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(
      2,
      '0'
    )}`;

    const userMsg: ChatMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      text,
      timestamp: ts,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!textOverride) setInput('');
    setIsSending(true);
    setErrorMsg(null);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          persona,
          speedMode,
          language,
          messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          portfolioContext: {
            totalNav,
            unrealizedPnlTotal,
            aggregateDriftScore,
            breachCount,
            driftThreshold,
            topHoldings: holdings.slice(0, 6).map((h) => ({
              symbol: h.symbol,
              currentWeight: Number(h.currentWeight.toFixed(1)),
              targetWeight: Number(h.targetWeight.toFixed(1)),
              status: h.status,
            })),
          },
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || `Chat request failed (${response.status})`);
      }

      const replyNow = new Date();
      const replyTs = `${String(replyNow.getHours()).padStart(2, '0')}:${String(
        replyNow.getMinutes()
      ).padStart(2, '0')}`;

      setMessages((prev) => [
        ...prev,
        {
          id: `msg-m-${Date.now()}`,
          role: 'model',
          text: payload.reply,
          timestamp: replyTs,
          modelUsed: payload.modelUsed,
        },
      ]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to reach Gemini Desk Assistant.'
      );
    } finally {
      setIsSending(false);
    }
  };

  const starterPrompts = isThai
    ? [
        'สรุปความเสี่ยงและการเบี่ยงเบนของพอร์ตตอนนี้',
        'ควรปรับลด NVDA หรือป้องกันความเสี่ยงอย่างไร?',
        'เทียบข้อดีข้อเสียระหว่าง SOR กับ TWAP สำหรับพอร์ตนี้',
      ]
    : [
        'Summarize current portfolio drift & breaches',
        'How should I hedge NVDA concentration risk?',
        'Compare SOR vs TWAP for my pending rebalance',
      ];

  return (
    <>
      {/* Floating Chat Launcher */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open Gemini Desk Assistant"
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-fixed text-on-primary font-semibold text-[12.5px] shadow-[0_8px_28px_rgba(76,215,246,0.35)] transition-all cursor-pointer"
        >
          <MessageSquareText className="w-4 h-4" />
          <span>{isThai ? 'ผู้ช่วยกลยุทธ์ AI' : 'Desk AI Chat'}</span>
          {messages.length > 0 && (
            <span className="px-1.5 py-0.5 rounded bg-on-primary/15 text-[10px] font-mono">
              {messages.length}
            </span>
          )}
        </button>
      )}

      {/* Multi-Turn Chat Window */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Gemini Institutional Desk Assistant"
          className="fixed bottom-5 right-5 z-50 w-[410px] max-w-[calc(100vw-2rem)] h-[560px] max-h-[82vh] bg-surface-container-low border border-outline-variant/30 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 bg-surface-container-lowest border-b border-outline-variant/20 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-display text-[13.5px] font-bold text-on-surface truncate">
                  {isThai ? 'ผู้ช่วยวิเคราะห์ APEX Desk AI' : 'APEX Desk AI Strategist'}
                </span>
                <span className="text-[10px] font-mono text-secondary truncate">
                  {speedMode === 'fast' ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setErrorMsg(null);
                }}
                title={isThai ? 'ล้างประวัติแชท' : 'Clear conversation'}
                className="p-1.5 rounded-lg text-outline hover:text-on-surface hover:bg-surface-container-high cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close chat"
                className="p-1.5 rounded-lg text-outline hover:text-on-surface hover:bg-surface-container-high cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Role & Model Bar */}
          <div className="px-3 py-2 bg-surface-container-lowest/60 border-b border-outline-variant/15 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1">
              {PERSONA_OPTIONS.map((p) => {
                const active = p.id === persona;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPersona(p.id)}
                    className={`px-2 py-1 rounded text-[10.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-primary/20 text-primary font-semibold'
                        : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
                    }`}
                  >
                    {isThai ? p.thLabel : p.enLabel}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setSpeedMode((prev) => (prev === 'balanced' ? 'fast' : 'balanced'))}
              title="Toggle model speed (gemini-4-hydrogen vs gemini-3.1-flash-lite)"
              className="px-2 py-1 rounded bg-surface-container border border-outline-variant/25 text-[10px] font-mono text-on-surface-variant hover:text-primary flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Zap className="w-3 h-3 text-primary" />
              <span>{speedMode === 'fast' ? 'Fast' : 'Balanced'}</span>
            </button>
          </div>

          {/* Scrollable Conversation Thread */}
          <div className="flex-1 overflow-y-auto p-3.5 flex flex-col gap-3">
            {/* System Role Welcome Banner */}
            <div className="bg-surface-container-lowest/90 border border-outline-variant/20 rounded-xl p-3 flex items-start gap-2.5">
              <Bot className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <div className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold text-primary">
                  {isThai ? activePersonaMeta.thLabel : activePersonaMeta.enLabel}
                </span>
                <p className="text-[11.5px] text-on-surface-variant leading-snug">
                  {isThai ? activePersonaMeta.thGreeting : activePersonaMeta.enGreeting}
                </p>
              </div>
            </div>

            {messages.length === 0 && (
              <div className="flex flex-col gap-1.5 pt-1">
                <span className="text-[10px] uppercase tracking-wider text-outline font-semibold px-1">
                  {isThai ? 'คำถามแนะนำ:' : 'Suggested Desk Prompts:'}
                </span>
                {starterPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="text-left px-3 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high border border-outline-variant/15 text-[11.5px] text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-2 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  <div
                    className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                      isUser
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container-high text-primary'
                    }`}
                  >
                    {isUser ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                  </div>
                  <div
                    className={`max-w-[82%] rounded-xl px-3 py-2 text-[12px] leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-primary/20 text-on-surface border border-primary/30'
                        : 'bg-surface-container text-on-surface-variant border border-outline-variant/15'
                    }`}
                  >
                    <div>{msg.text}</div>
                    <div className="mt-1 flex items-center justify-end gap-2 text-[9.5px] font-mono text-outline">
                      {msg.modelUsed && <span>{msg.modelUsed}</span>}
                      <span>{msg.timestamp}</span>
                    </div>
                  </div>
                </div>
              );
            })}

            {isSending && (
              <div className="flex items-center gap-2 text-[11.5px] text-outline px-1">
                <Bot className="w-4 h-4 text-primary animate-pulse" />
                <span>{isThai ? 'กำลังประมวลผลคำตอบ...' : 'Thinking...'}</span>
              </div>
            )}

            {(errorMsg || micError) && (
              <div className="bg-error-container/25 border border-error/40 rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-[11.5px] text-error">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{micError || errorMsg}</span>
                </div>
                {micError && (
                  <button
                    type="button"
                    onClick={() => setMicError(null)}
                    className="text-error/80 hover:text-error cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            <div ref={threadEndRef} />
          </div>

          {/* Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 bg-surface-container-lowest border-t border-outline-variant/20 flex items-end gap-2"
          >
            <textarea
              ref={inputRef}
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                } else if (e.key === 'Escape') {
                  setIsOpen(false);
                }
              }}
              placeholder={
                micStatus === 'recording'
                  ? isThai
                    ? `กำลังบันทึกเสียง (${micElapsedSec}s)... กดหยุดเพื่อถอดความ`
                    : `Recording (${micElapsedSec}s)... tap stop to transcribe`
                  : micStatus === 'transcribing'
                  ? isThai
                    ? 'กำลังถอดความเสียงด้วย gemini-3.5-transcribe...'
                    : 'Transcribing audio via gemini-3.5-transcribe...'
                  : isThai
                  ? 'ถามเกี่ยวกับพอร์ต ความเสี่ยง หรือการปรับสมดุล...'
                  : 'Ask about drift, hedging, or execution...'
              }
              className="flex-1 resize-none bg-surface-container border border-outline-variant/25 rounded-xl px-3 py-2 text-[12px] text-on-surface placeholder:text-outline/60 focus:outline-none focus:border-primary"
            />
            <button
              type="button"
              disabled={micStatus === 'transcribing' || isSending}
              onClick={toggleRecording}
              title={
                micStatus === 'recording'
                  ? isThai
                    ? 'หยุดบันทึกและถอดความ'
                    : 'Stop & transcribe audio'
                  : isThai
                  ? 'บันทึกเสียงด้วยไมโครโฟน (gemini-3.5-transcribe)'
                  : 'Voice input via microphone (gemini-3.5-transcribe)'
              }
              aria-label={
                micStatus === 'recording' ? 'Stop microphone recording' : 'Record audio input'
              }
              className={`p-2.5 rounded-xl transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0 ${
                micStatus === 'recording'
                  ? 'bg-error text-on-primary animate-pulse'
                  : 'bg-surface-container-high hover:bg-surface-bright text-primary border border-outline-variant/25'
              }`}
            >
              {micStatus === 'transcribing' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : micStatus === 'recording' ? (
                <Square className="w-4 h-4" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>
            <button
              type="submit"
              disabled={!input.trim() || isSending || micStatus !== 'idle'}
              aria-label="Send message"
              className="p-2.5 rounded-xl bg-primary hover:bg-primary-fixed text-on-primary transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
