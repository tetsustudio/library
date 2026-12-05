export const MAX_DICTATION_MS = 3 * 60_000;
export const MAX_AUDIO_BYTES = 5 * 1024 * 1024;

const AUDIO_TYPES = ['audio/webm', 'audio/ogg', 'audio/mp4'] as const;

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

export function speechRecognitionCtor(): SpeechRecognitionCtor | null {
  const w = globalThis as { SpeechRecognition?: SpeechRecognitionCtor; webkitSpeechRecognition?: SpeechRecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** First audio type the service accepts that this browser can record, without codec parameters. */
export function recordableAudioType(): string | null {
  if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) return null;
  return AUDIO_TYPES.find((t) => MediaRecorder.isTypeSupported(t)) ?? null;
}

export interface Session {
  /** Stops early; the result still arrives through `done`. */
  stop(): void;
  done: Promise<string | Blob>;
}

/** Records audio until `stop()` or 3 minutes. Resolves with the recorded blob. */
export async function recordAudio(contentType: string): Promise<Session> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const recorder = new MediaRecorder(stream, { mimeType: contentType });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => chunks.push(e.data);
  const done = new Promise<Blob>((resolve) => {
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      clearTimeout(timer);
      resolve(new Blob(chunks, { type: contentType }));
    };
  });
  const timer = setTimeout(() => recorder.state !== 'inactive' && recorder.stop(), MAX_DICTATION_MS);
  recorder.start();
  return { stop: () => recorder.state !== 'inactive' && recorder.stop(), done };
}

/** Browser speech recognition fallback, until `stop()` or 3 minutes. Resolves with the final text. */
export function recognizeSpeech(Ctor: SpeechRecognitionCtor, lang: string): Session {
  const rec = new Ctor();
  rec.lang = lang;
  rec.continuous = true;
  rec.interimResults = false;
  const parts: string[] = [];
  rec.onresult = (event) => {
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      if (result?.isFinal && result[0]) parts.push(result[0].transcript.trim());
    }
  };
  const done = new Promise<string>((resolve) => {
    rec.onend = () => {
      clearTimeout(timer);
      resolve(parts.join(' '));
    };
    rec.onerror = () => rec.stop();
  });
  const timer = setTimeout(() => rec.stop(), MAX_DICTATION_MS);
  rec.start();
  return { stop: () => rec.stop(), done };
}
