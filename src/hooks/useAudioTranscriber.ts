import { useCallback, useEffect, useRef, useState } from 'react';

export type TranscriberStatus = 'idle' | 'recording' | 'transcribing';

interface UseAudioTranscriberOptions {
  language?: 'en' | 'th';
  onTranscribed?: (transcript: string) => void;
}

function pickSupportedMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return undefined;
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type));
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('Failed to encode audio recording.'));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error('Failed to read recorded audio buffer.'));
    reader.readAsDataURL(blob);
  });
}

export function useAudioTranscriber(options: UseAudioTranscriberOptions = {}) {
  const { language = 'en', onTranscribed } = options;

  const [status, setStatus] = useState<TranscriberStatus>('idle');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [lastTranscript, setLastTranscript] = useState<string>('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  const stopTracks = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore cleanup stop errors
        }
      }
      stopTracks();
    };
  }, [stopTracks]);

  const transcribeBlob = useCallback(
    async (blob: Blob, mimeType: string) => {
      if (!mountedRef.current) return;
      setStatus('transcribing');
      setError(null);
      try {
        if (blob.size < 256) {
          throw new Error(
            language === 'th'
              ? 'เสียงสั้นเกินไป กรุณาบันทึกใหม่อีกครั้ง'
              : 'Recording was too short. Please hold or speak a little longer.'
          );
        }

        const audioBase64 = await blobToBase64(blob);
        const res = await fetch('/api/transcribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            audioBase64,
            mimeType,
            language,
          }),
        });

        const payload = (await res.json()) as {
          transcript?: string;
          error?: string;
        };

        if (!res.ok || !payload.transcript) {
          throw new Error(
            payload.error ||
              (language === 'th'
                ? 'ไม่สามารถถอดความเสียงด้วย Gemini ได้'
                : 'Audio transcription failed.')
          );
        }

        if (!mountedRef.current) return;
        setLastTranscript(payload.transcript);
        onTranscribed?.(payload.transcript);
      } catch (err) {
        if (!mountedRef.current) return;
        const msg = err instanceof Error ? err.message : 'Unable to transcribe audio.';
        setError(msg);
      } finally {
        if (mountedRef.current) {
          setStatus('idle');
          setElapsedSec(0);
        }
      }
    },
    [language, onTranscribed]
  );

  const startRecording = useCallback(async () => {
    if (status !== 'idle') return;
    setError(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setError(
        language === 'th'
          ? 'เบราว์เซอร์นี้ไม่รองรับการบันทึกเสียงไมโครโฟน'
          : 'Microphone recording is not supported in this browser environment.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = pickSupportedMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const finalMime = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: finalMime });
        chunksRef.current = [];
        stopTracks();
        void transcribeBlob(blob, finalMime);
      };

      recorder.onerror = () => {
        stopTracks();
        if (mountedRef.current) {
          setStatus('idle');
          setError(
            language === 'th'
              ? 'เกิดข้อผิดพลาดในการบันทึกเสียงจากไมโครโฟน'
              : 'Microphone recording error occurred.'
          );
        }
      };

      recorder.start(250);
      setStatus('recording');
      setElapsedSec(0);
      timerRef.current = window.setInterval(() => {
        setElapsedSec((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      stopTracks();
      const domErr = err as { name?: string; message?: string };
      if (domErr?.name === 'NotAllowedError' || domErr?.name === 'PermissionDeniedError') {
        setError(
          language === 'th'
            ? 'กรุณาอนุญาตการใช้งานไมโครโฟนในเบราว์เซอร์'
            : 'Microphone permission denied. Please allow microphone access to transcribe audio.'
        );
      } else {
        setError(
          domErr?.message ||
            (language === 'th'
              ? 'ไม่สามารถเปิดใช้งานไมโครโฟนได้'
              : 'Unable to access microphone.')
        );
      }
      setStatus('idle');
    }
  }, [language, status, stopTracks, transcribeBlob]);

  const stopRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    } else {
      stopTracks();
      setStatus('idle');
    }
  }, [stopTracks]);

  const toggleRecording = useCallback(() => {
    if (status === 'recording') {
      stopRecording();
    } else if (status === 'idle') {
      void startRecording();
    }
  }, [startRecording, status, stopRecording]);

  return {
    status,
    elapsedSec,
    error,
    setError,
    lastTranscript,
    startRecording,
    stopRecording,
    toggleRecording,
  };
}
