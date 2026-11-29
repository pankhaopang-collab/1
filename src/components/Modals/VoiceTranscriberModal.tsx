import React, { useEffect, useState } from 'react';
import {
  Mic,
  Square,
  X,
  Copy,
  Check,
  Send,
  AlertTriangle,
  Loader2,
  AudioLines,
} from 'lucide-react';
import { useWorkstation } from '../../context/WorkstationContext';
import { useAudioTranscriber } from '../../hooks/useAudioTranscriber';

interface TranscriptHistoryEntry {
  id: string;
  text: string;
  timestamp: string;
}

function formatTimer(sec: number): string {
  const mins = Math.floor(sec / 60);
  const secs = sec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const VoiceTranscriberModal: React.FC = () => {
  const {
    voiceModalOpen,
    setVoiceModalOpen,
    setDeskChatOpen,
    setChatInputDraft,
    language,
    pushToast,
    t,
  } = useWorkstation();

  const isThai = language === 'th';
  const [transcriptText, setTranscriptText] = useState('');
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<TranscriptHistoryEntry[]>([]);

  const { status, elapsedSec, error, setError, toggleRecording, stopRecording } =
    useAudioTranscriber({
      language,
      onTranscribed: (text) => {
        setTranscriptText(text);
        setHistory((prev) => [
          {
            id: `tr-${Date.now()}`,
            text,
            timestamp: new Date().toLocaleTimeString('en-US', {
              hour12: false,
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            }),
          },
          ...prev.slice(0, 4),
        ]);
        pushToast(
          t.voiceTranscribe.toastSuccessTitle,
          t.voiceTranscribe.toastSuccessDesc,
          'secondary'
        );
      },
    });

  useEffect(() => {
    if (!voiceModalOpen && status === 'recording') {
      stopRecording();
    }
  }, [voiceModalOpen, status, stopRecording]);

  useEffect(() => {
    if (!voiceModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setVoiceModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [voiceModalOpen, setVoiceModalOpen]);

  if (!voiceModalOpen) return null;

  const handleCopy = async () => {
    if (!transcriptText.trim()) return;
    try {
      await navigator.clipboard.writeText(transcriptText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      pushToast('Clipboard Unavailable', 'Select and copy the transcript text directly.', 'tertiary');
    }
  };

  const handleSendToDeskAi = () => {
    if (!transcriptText.trim()) return;
    setChatInputDraft(transcriptText.trim());
    setVoiceModalOpen(false);
    setDeskChatOpen(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => setVoiceModalOpen(false)}
    >
      <div
        role="dialog"
        aria-label={t.voiceTranscribe.title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-surface-container-low border border-outline-variant/30 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-3.5 bg-surface-container-lowest border-b border-outline-variant/20 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center">
              <AudioLines className="w-4 h-4" />
            </div>
            <div className="flex flex-col">
              <span className="font-display text-[15px] font-bold text-on-surface">
                {t.voiceTranscribe.title}
              </span>
              <span className="text-[10.5px] font-mono text-secondary">
                gemini-3.5-transcribe
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setVoiceModalOpen(false)}
            aria-label="Close voice transcriber"
            className="p-1.5 rounded-lg text-outline hover:text-on-surface hover:bg-surface-container-high cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 flex flex-col gap-4">
          <p className="text-[12px] text-on-surface-variant leading-relaxed">
            {t.voiceTranscribe.subtitle}
          </p>

          {/* Microphone Control Pod */}
          <div className="bg-surface-container-lowest border border-outline-variant/20 rounded-xl p-4 flex flex-col items-center gap-3">
            <button
              type="button"
              disabled={status === 'transcribing'}
              onClick={toggleRecording}
              className={`w-16 h-16 rounded-full flex items-center justify-center transition-all cursor-pointer disabled:opacity-60 disabled:cursor-wait ${
                status === 'recording'
                  ? 'bg-error text-on-primary shadow-[0_0_24px_rgba(255,107,107,0.45)] animate-pulse'
                  : 'bg-primary text-on-primary hover:bg-primary-fixed shadow-[0_0_20px_rgba(76,215,246,0.28)]'
              }`}
              aria-label={
                status === 'recording'
                  ? t.voiceTranscribe.stopRecording
                  : t.voiceTranscribe.startRecording
              }
            >
              {status === 'transcribing' ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : status === 'recording' ? (
                <Square className="w-6 h-6" />
              ) : (
                <Mic className="w-6 h-6" />
              )}
            </button>

            <div className="flex flex-col items-center gap-0.5 text-center">
              <span className="text-[12.5px] font-semibold text-on-surface">
                {status === 'recording'
                  ? t.voiceTranscribe.recordingLabel
                  : status === 'transcribing'
                  ? t.voiceTranscribe.transcribingLabel
                  : t.voiceTranscribe.idleLabel}
              </span>
              <span className="font-mono text-[11px] text-primary tabular-nums">
                {status === 'recording'
                  ? `REC ${formatTimer(elapsedSec)}`
                  : status === 'transcribing'
                  ? isThai
                    ? 'กำลังถอดความเสียง...'
                    : 'Processing audio with Gemini...'
                  : t.voiceTranscribe.readyHint}
              </span>
            </div>
          </div>

          {error && (
            <div className="bg-error-container/25 border border-error/40 rounded-lg px-3 py-2.5 flex items-start justify-between gap-2 text-[11.5px] text-error">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={() => setError(null)}
                className="text-error/80 hover:text-error cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Transcript Output */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] uppercase tracking-wider text-outline font-semibold">
                {t.voiceTranscribe.transcriptLabel}
              </span>
              {transcriptText && (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="text-[11px] text-primary hover:text-primary-fixed flex items-center gap-1 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? t.voiceTranscribe.copied : t.voiceTranscribe.copy}</span>
                </button>
              )}
            </div>
            <textarea
              rows={3}
              value={transcriptText}
              onChange={(e) => setTranscriptText(e.target.value)}
              placeholder={t.voiceTranscribe.placeholder}
              className="w-full bg-surface-container-lowest border border-outline-variant/25 rounded-xl p-3 text-[12.5px] text-on-surface placeholder:text-outline/60 focus:outline-none focus:border-primary resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => setTranscriptText('')}
              disabled={!transcriptText}
              className="px-3 py-2 rounded-lg bg-surface-container-high hover:bg-surface-bright text-on-surface-variant text-[12px] font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {t.voiceTranscribe.clear}
            </button>

            <button
              type="button"
              disabled={!transcriptText.trim()}
              onClick={handleSendToDeskAi}
              className="px-4 py-2 rounded-lg bg-primary hover:bg-primary-fixed text-on-primary text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{t.voiceTranscribe.sendToChat}</span>
            </button>
          </div>

          {/* Recent Session Transcripts */}
          {history.length > 0 && (
            <div className="border-t border-outline-variant/15 pt-3 flex flex-col gap-1.5">
              <span className="text-[10px] uppercase tracking-wider text-outline font-semibold">
                {t.voiceTranscribe.recentNotes}
              </span>
              <div className="max-h-28 overflow-y-auto flex flex-col gap-1.5">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTranscriptText(item.text)}
                    className="text-left px-2.5 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high transition-colors flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="text-[11.5px] text-on-surface-variant truncate">
                      {item.text}
                    </span>
                    <span className="text-[10px] font-mono text-outline shrink-0">
                      {item.timestamp}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
