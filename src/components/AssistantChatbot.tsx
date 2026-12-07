import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  FileDown,
  FileText,
  ImagePlus,
  Maximize2,
  MessageSquare,
  Mic,
  Minimize2,
  Printer,
  RotateCcw,
  Send,
  Square,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { downloadWordDocument, printDocumentAsPdf } from '../utils/documentExport';
import { httpJson } from '../utils/http';
import { RichMessageContent } from './RichMessageContent';

const ASSISTANT_LOGO_SRC = '/src/assets/images/assistant_brain_green_1796625746084.jpg';
const MAX_IMAGES_PER_MESSAGE = 3;
const MAX_IMAGE_BASE64_BYTES = 5_000_000;
const ALLOWED_IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);

interface ChatImage {
  id: string;
  mimeType: string;
  data: string;
  name?: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  images?: ChatImage[];
  createdAt: number;
}

interface AssistantChatbotProps {
  activeSection?: string;
}

function readFileAsBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = res.indexOf(',');
      resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
    };
    reader.onerror = () => reject(new Error('FILE_READ_FAILED'));
    reader.readAsDataURL(blob);
  });
}

async function prepareChatImage(file: File): Promise<ChatImage> {
  const rawType = file.type.toLowerCase().trim();
  if (!ALLOWED_IMAGE_TYPES.has(rawType)) {
    throw new Error('Format non supporté (utilisez PNG, JPG, WEBP ou GIF).');
  }

  // Keep GIFs untouched to preserve frames if within limit
  if (rawType === 'image/gif' || file.size <= 900_000) {
    const base64 = await readFileAsBase64(file);
    if (base64.length > MAX_IMAGE_BASE64_BYTES) {
      throw new Error('Image trop volumineuse (max 4 Mo).');
    }
    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      mimeType: rawType === 'image/jpg' ? 'image/jpeg' : rawType,
      data: base64,
      name: file.name,
    };
  }

  // Downscale large photos cleanly via offscreen canvas for faster multimodal analysis
  try {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('IMAGE_READ_ERROR'));
      reader.readAsDataURL(file);
    });

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const imageEl = new Image();
      imageEl.onload = () => resolve(imageEl);
      imageEl.onerror = () => reject(new Error('IMAGE_DECODE_ERROR'));
      imageEl.src = dataUrl;
    });

    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('NO_CANVAS_CTX');
    ctx.drawImage(img, 0, 0, width, height);

    const outMime = rawType === 'image/png' ? 'image/png' : 'image/jpeg';
    const outUrl = canvas.toDataURL(outMime, 0.86);
    const commaIdx = outUrl.indexOf(',');
    const base64 = commaIdx >= 0 ? outUrl.slice(commaIdx + 1) : outUrl;

    if (base64.length > MAX_IMAGE_BASE64_BYTES) {
      const compressedUrl = canvas.toDataURL('image/jpeg', 0.72);
      const cIdx = compressedUrl.indexOf(',');
      const cBase64 = cIdx >= 0 ? compressedUrl.slice(cIdx + 1) : compressedUrl;
      if (cBase64.length > MAX_IMAGE_BASE64_BYTES) {
        throw new Error('Image trop volumineuse après compression.');
      }
      return {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        mimeType: 'image/jpeg',
        data: cBase64,
        name: file.name,
      };
    }

    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      mimeType: outMime,
      data: base64,
      name: file.name,
    };
  } catch {
    const base64 = await readFileAsBase64(file);
    if (base64.length > MAX_IMAGE_BASE64_BYTES) {
      throw new Error('Image trop volumineuse (max 4 Mo).');
    }
    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      mimeType: rawType === 'image/jpg' ? 'image/jpeg' : rawType,
      data: base64,
      name: file.name,
    };
  }
}

function pickSupportedAudioMime(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const AssistantChatbot: React.FC<AssistantChatbotProps> = ({ activeSection }) => {
  const { currentUser, getAuthHeaders } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [pendingImages, setPendingImages] = useState<ChatImage[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [streamingMsgId, setStreamingMsgId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [logoError, setLogoError] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Voice recording & transcription state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamAbortRef = useRef<AbortController | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<number | null>(null);

  const stopMediaTracks = useCallback(() => {
    if (recordingTimerRef.current !== null) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
    setIsRecording(false);
    setRecordingSeconds(0);
  }, []);

  // Reset conversation & cancel active tasks when switching logged-in account
  useEffect(() => {
    streamAbortRef.current?.abort();
    streamAbortRef.current = null;
    stopMediaTracks();
    setMessages([]);
    setInput('');
    setPendingImages([]);
    setError(null);
    setIsSending(false);
    setStreamingMsgId(null);
    setIsOpen(false);
  }, [currentUser?.uid, stopMediaTracks]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      streamAbortRef.current?.abort();
      stopMediaTracks();
    };
  }, [stopMediaTracks]);

  useEffect(() => {
    if (isOpen) {
      listEndRef.current?.scrollIntoView({
        behavior: streamingMsgId ? 'auto' : 'smooth',
      });
    }
  }, [messages, isSending, isOpen, streamingMsgId]);

  useEffect(() => {
    if (isOpen) {
      const timer = window.setTimeout(() => inputRef.current?.focus(), 120);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen]);

  // Auto-resize textarea cleanly
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [input, isOpen, isExpanded]);

  const roleSubtitle = useMemo(() => {
    if (!currentUser) return 'SYNAPSE COACH';
    if (currentUser.role === 'student') {
      return `Élève · ${currentUser.classLevel || 'Programme général'}`;
    }
    if (currentUser.role === 'teacher') {
      return `Enseignant · ${currentUser.subject || 'Soutien scolaire'}`;
    }
    return 'Direction · SYNAPSE COACH';
  }, [currentUser]);

  const authorExportLabel = useMemo(() => {
    if (!currentUser) return 'SYNAPSE COACH';
    return `${currentUser.name} · ${roleSubtitle}`;
  }, [currentUser, roleSubtitle]);

  const starterPrompts = useMemo(() => {
    if (currentUser?.role === 'student') {
      return [
        'Explique-moi le raisonnement par récurrence étape par étape',
        'Trace la courbe de f(x) = x² - 2x - 3 et analyse ses variations',
        'Crée une fiche de révision structurée sur les suites numériques',
        'Aide-moi à corriger un exercice (je peux joindre une photo)',
      ];
    }
    if (currentUser?.role === 'teacher') {
      return [
        'Rédige une fiche de cours complète avec exercices progressifs',
        'Trace la courbe de f(x) = -x² + 4x - 1 pour illustrer le sommet',
        'Crée un sujet de devoir maison structuré avec barème et corrigé',
        'Comment aider un élève qui bloque sur une notion clé ?',
      ];
    }
    return [
      'Rédige un document de suivi pédagogique pour les familles',
      'Crée un plan de semaine de révisions structuré par matière',
      'Trace la courbe de f(x) = x² - 2x - 3 avec son axe de symétrie',
      'Synthèse des bonnes pratiques pour accompagner les classes d’examen',
    ];
  }, [currentUser?.role]);

  if (!currentUser) return null;

  const addImageFiles = async (files: FileList | File[]) => {
    const list = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (list.length === 0) return;

    const remainingSlots = MAX_IMAGES_PER_MESSAGE - pendingImages.length;
    if (remainingSlots <= 0) {
      setError(`Vous pouvez joindre au maximum ${MAX_IMAGES_PER_MESSAGE} images par message.`);
      return;
    }

    setError(null);
    const chosen = list.slice(0, remainingSlots);
    try {
      const prepared = await Promise.all(chosen.map((file) => prepareChatImage(file)));
      setPendingImages((prev) => [...prev, ...prepared].slice(0, MAX_IMAGES_PER_MESSAGE));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible de charger cette image.'
      );
    }
  };

  const removePendingImage = (id: string) => {
    setPendingImages((prev) => prev.filter((img) => img.id !== id));
  };

  const stopGeneration = () => {
    streamAbortRef.current?.abort();
    streamAbortRef.current = null;
    setIsSending(false);
    setStreamingMsgId(null);
  };

  const sendMessage = async (rawText?: string) => {
    const content = (rawText ?? input).trim();
    const attachedImages = rawText === undefined ? pendingImages : [];
    if ((!content && attachedImages.length === 0) || isSending) return;

    setError(null);
    const userMsg: ChatMessage = {
      id: `${Date.now()}-u`,
      role: 'user',
      text: content,
      images: attachedImages.length > 0 ? attachedImages : undefined,
      createdAt: Date.now(),
    };

    const modelMsgId = `${Date.now() + 1}-m`;
    const nextHistory = [...messages, userMsg];

    setMessages([
      ...nextHistory,
      {
        id: modelMsgId,
        role: 'model',
        text: '',
        createdAt: Date.now() + 1,
      },
    ]);

    if (rawText === undefined) {
      setInput('');
      setPendingImages([]);
    }
    setIsSending(true);
    setStreamingMsgId(modelMsgId);

    const abortController = new AbortController();
    streamAbortRef.current = abortController;

    const requestPayload = {
      messages: nextHistory.map((m) => ({
        role: m.role,
        text: m.text,
        images: m.images?.map((img) => ({
          mimeType: img.mimeType,
          data: img.data,
        })),
      })),
      activeSection: activeSection || '',
    };

    let receivedAnyChunk = false;

    const removeEmptyModelPlaceholder = () => {
      setMessages((prev) =>
        prev.filter((m) => !(m.id === modelMsgId && m.text.trim() === ''))
      );
    };

    try {
      const response = await fetch('/api/chat/stream', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify(requestPayload),
        signal: abortController.signal,
      });

      const contentType = (response.headers.get('content-type') || '').toLowerCase();

      if (!response.ok || !response.body || !contentType.includes('text/event-stream')) {
        // Parse server JSON error if non-HTML, otherwise fall back to XHR /api/chat
        if (!response.ok && contentType.includes('application/json')) {
          const errJson = (await response.json().catch(() => ({}))) as { error?: string };
          throw new Error(errJson.error || 'STREAM_SERVER_ERROR');
        }
        throw new Error('FALLBACK_TO_XHR');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let sseBuffer = '';

      const processLine = (line: string) => {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) return;
        const jsonPart = trimmed.slice(5).trim();
        if (!jsonPart) return;

        try {
          const eventData = JSON.parse(jsonPart) as {
            chunk?: string;
            error?: string;
            done?: boolean;
          };
          if (eventData.error) {
            throw new Error(eventData.error);
          }
          if (eventData.chunk) {
            receivedAnyChunk = true;
            const piece = eventData.chunk;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === modelMsgId ? { ...m, text: m.text + piece } : m
              )
            );
          }
        } catch (parseErr) {
          if (parseErr instanceof Error && parseErr.message !== 'Unexpected end of JSON input') {
            throw parseErr;
          }
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        sseBuffer += decoder.decode(value, { stream: true });
        const lines = sseBuffer.split('\n');
        sseBuffer = lines.pop() ?? '';
        for (const line of lines) {
          processLine(line);
        }
      }

      sseBuffer += decoder.decode();
      if (sseBuffer.trim()) {
        for (const line of sseBuffer.split('\n')) {
          processLine(line);
        }
      }

      if (!receivedAnyChunk && !abortController.signal.aborted) {
        throw new Error('FALLBACK_TO_XHR');
      }
    } catch (streamErr) {
      if (abortController.signal.aborted) {
        removeEmptyModelPlaceholder();
        return;
      }

      // If SSE failed before emitting chunks (e.g. fetch intercepted by extension), use XHR fallback
      if (!receivedAnyChunk) {
        try {
          const fallbackRes = await httpJson('/api/chat', {
            method: 'POST',
            timeoutMs: 35000,
            retries: 0,
            headers: {
              'Content-Type': 'application/json',
              ...getAuthHeaders(),
            },
            body: JSON.stringify(requestPayload),
            signal: abortController.signal,
          });

          if (!fallbackRes.ok) {
            removeEmptyModelPlaceholder();
            setError(
              (fallbackRes.data.error as string | undefined) ||
                'Impossible d’obtenir une réponse pour le moment.'
            );
            return;
          }

          const replyText = String(fallbackRes.data.reply || '').trim();
          if (!replyText) {
            removeEmptyModelPlaceholder();
            setError('Réponse vide reçue du serveur.');
            return;
          }

          setMessages((prev) =>
            prev.map((m) =>
              m.id === modelMsgId ? { ...m, text: replyText } : m
            )
          );
          return;
        } catch (fallbackErr) {
          removeEmptyModelPlaceholder();
          if (abortController.signal.aborted) return;
          const isTimeout =
            fallbackErr instanceof Error && fallbackErr.message === 'REQUEST_TIMEOUT';
          setError(
            isTimeout
              ? 'La réponse met trop de temps à arriver. Essayez une question plus courte.'
              : fallbackErr instanceof Error && fallbackErr.message !== 'FALLBACK_TO_XHR'
              ? fallbackErr.message
              : 'Connexion au serveur interrompue. Rechargez la page et réessayez.'
          );
          return;
        }
      }

      // Partial stream received before error
      removeEmptyModelPlaceholder();
      setError(
        streamErr instanceof Error
          ? streamErr.message
          : 'La réponse a été interrompue.'
      );
    } finally {
      if (streamAbortRef.current === abortController) {
        streamAbortRef.current = null;
      }
      setIsSending(false);
      setStreamingMsgId(null);
    }
  };

  const startVoiceRecording = async () => {
    if (isRecording || isTranscribing || isSending) return;
    setError(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      setError('Votre navigateur ne prend pas en charge l’enregistrement vocal.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const mimeType = pickSupportedAudioMime();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev: BlobEvent) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const chunks = audioChunksRef.current;
        const recordedMime = recorder.mimeType || mimeType || 'audio/webm';
        stopMediaTracks();

        if (chunks.length === 0) return;
        const audioBlob = new Blob(chunks, { type: recordedMime });
        if (audioBlob.size < 400) return;

        setIsTranscribing(true);
        try {
          const base64Audio = await readFileAsBase64(audioBlob);
          const result = await httpJson('/api/chat/transcribe', {
            method: 'POST',
            timeoutMs: 30000,
            retries: 0,
            headers: {
              'Content-Type': 'application/json',
              ...getAuthHeaders(),
            },
            body: JSON.stringify({
              mimeType: recordedMime,
              data: base64Audio,
            }),
          });

          if (!result.ok) {
            setError(
              (result.data.error as string | undefined) ||
                'Impossible de transcrire votre message vocal.'
            );
            return;
          }

          const transcript = String(result.data.transcript || '').trim();
          if (!transcript) {
            setError('Aucune parole détectée dans l’enregistrement.');
            return;
          }

          setInput((prev) => {
            const trimmed = prev.trimEnd();
            return trimmed ? `${trimmed} ${transcript}` : transcript;
          });
          window.setTimeout(() => inputRef.current?.focus(), 60);
        } catch {
          setError('Erreur lors de la transcription vocale. Veuillez réessayer.');
        } finally {
          setIsTranscribing(false);
        }
      };

      recorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      recordingTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => {
          if (prev >= 89) {
            mediaRecorderRef.current?.stop();
            return 90;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err) {
      stopMediaTracks();
      const errName = err instanceof Error ? err.name : '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setError(
          'Accès au microphone refusé. Autorisez le microphone dans les paramètres du navigateur.'
        );
      } else if (errName === 'NotFoundError') {
        setError('Aucun microphone détecté sur cet appareil.');
      } else {
        setError('Impossible de démarrer le microphone.');
      }
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      stopMediaTracks();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const imageFiles: File[] = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) imageFiles.push(file);
      }
    }
    if (imageFiles.length > 0) {
      e.preventDefault();
      addImageFiles(imageFiles);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Clipboard unavailable in restricted browser context
    }
  };

  const handleInsertDocTemplate = () => {
    const prefix = 'Rédige un document complet et bien structuré (avec titres et sections) sur : ';
    setInput((prev) => (prev.trim() ? prev : prefix));
    window.setTimeout(() => inputRef.current?.focus(), 50);
  };

  const handleReset = () => {
    if (isSending) {
      stopGeneration();
    }
    stopMediaTracks();
    setMessages([]);
    setPendingImages([]);
    setError(null);
    setInput('');
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 print:hidden">
      {isOpen ? (
        <section
          aria-label="Assistant pédagogique"
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
              setIsDragging(false);
            }
          }}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer?.files?.length) {
              addImageFiles(e.dataTransfer.files);
            }
          }}
          className={`relative bg-white dark:bg-[#0D131C] border border-slate-200 dark:border-emerald-500/30 rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all duration-200 ${
            isExpanded
              ? 'w-[calc(100vw-2rem)] sm:w-[min(920px,calc(100vw-3rem))] h-[min(85vh,780px)]'
              : 'w-[calc(100vw-2rem)] sm:w-[440px] h-[min(620px,calc(100vh-5.5rem))]'
          }`}
        >
          {/* Drag-and-drop image overlay */}
          {isDragging && (
            <div className="absolute inset-0 z-20 bg-emerald-950/75 backdrop-blur-xs flex flex-col items-center justify-center gap-2 text-white pointer-events-none">
              <Upload className="w-8 h-8 text-emerald-300" />
              <p className="text-sm font-semibold">
                Déposez vos images ici pour les analyser
              </p>
            </div>
          )}

          {/* Header */}
          <header className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#0A0E14] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#159957] text-white flex items-center justify-center shrink-0 overflow-hidden border border-emerald-700/30 shadow-xs">
                {logoError ? (
                  <MessageSquare className="w-5 h-5" />
                ) : (
                  <img
                    src={ASSISTANT_LOGO_SRC}
                    alt="Logo Assistant pédagogique"
                    onError={() => setLogoError(true)}
                    className="w-full h-full object-cover scale-[1.18]"
                  />
                )}
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  Assistant pédagogique
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {roleSubtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setIsExpanded((v) => !v)}
                title={isExpanded ? 'Réduire la fenêtre' : 'Agrandir la fenêtre'}
                aria-label={isExpanded ? 'Réduire la fenêtre' : 'Agrandir la fenêtre'}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {isExpanded ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={handleReset}
                disabled={messages.length === 0 && pendingImages.length === 0}
                title="Nouvelle conversation"
                aria-label="Nouvelle conversation"
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Fermer"
                aria-label="Fermer l’assistant"
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {messages.length === 0 ? (
              <div className="space-y-4 py-1">
                <div className="p-3.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/50 text-xs text-slate-700 dark:text-slate-200 leading-relaxed space-y-1">
                  <p className="font-semibold text-emerald-900 dark:text-emerald-200">
                    Discutez par écrit ou à la voix, analysez des images et créez des documents.
                  </p>
                  <p className="text-slate-600 dark:text-slate-300">
                    Chaque réponse structurée peut être copiée ou exportée en Word (.doc) et PDF imprimable.
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Suggestions rapides
                  </p>
                  <div className="grid grid-cols-1 gap-1.5">
                    {starterPrompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => sendMessage(prompt)}
                        className="w-full text-left px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/60 hover:border-[#159957] hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.role === 'user';
                const isThisStreaming = !isUser && streamingMsgId === msg.id;
                const showThinkingPlaceholder = isThisStreaming && !msg.text;

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                        isUser
                          ? 'bg-[#159957] text-white rounded-br-sm'
                          : 'bg-slate-100 dark:bg-slate-800/90 text-slate-900 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700 rounded-bl-sm'
                      }`}
                    >
                      {isUser ? (
                        <div className="space-y-2">
                          {msg.images && msg.images.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {msg.images.map((img) => (
                                <img
                                  key={img.id}
                                  src={`data:${img.mimeType};base64,${img.data}`}
                                  alt={img.name || 'Image jointe'}
                                  className="max-h-36 max-w-[180px] rounded-lg object-cover border border-white/25"
                                />
                              ))}
                            </div>
                          )}
                          {msg.text && (
                            <div className="whitespace-pre-wrap break-words">{msg.text}</div>
                          )}
                        </div>
                      ) : showThinkingPlaceholder ? (
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-300 py-0.5">
                          <span className="inline-block w-3.5 h-3.5 border-2 border-[#159957]/30 border-t-[#159957] rounded-full animate-spin" />
                          <span>Réflexion en cours...</span>
                        </div>
                      ) : (
                        <RichMessageContent
                          content={msg.text}
                          isStreaming={isThisStreaming}
                        />
                      )}
                    </div>

                    {!isUser && !isThisStreaming && msg.text.trim() && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 px-1">
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.text)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3 h-3 text-[#159957]" />
                              <span className="text-[#159957]">Copié</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copier</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            downloadWordDocument(msg.text, authorExportLabel)
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-[#159957] dark:text-slate-400 dark:hover:text-emerald-400 cursor-pointer"
                        >
                          <FileDown className="w-3 h-3" />
                          <span>Word (.doc)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            printDocumentAsPdf(msg.text, authorExportLabel)
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-[#159957] dark:text-slate-400 dark:hover:text-emerald-400 cursor-pointer"
                        >
                          <Printer className="w-3 h-3" />
                          <span>Imprimer / PDF</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 flex items-start gap-2 text-xs text-rose-800 dark:text-rose-200">
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div className="flex-1 leading-relaxed">{error}</div>
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          {/* Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D131C] shrink-0 space-y-2"
          >
            {/* Pending image thumbnails */}
            {pendingImages.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {pendingImages.map((img) => (
                  <div
                    key={img.id}
                    className="relative group w-14 h-14 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800"
                  >
                    <img
                      src={`data:${img.mimeType};base64,${img.data}`}
                      alt={img.name || 'Aperçu'}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removePendingImage(img.id)}
                      aria-label="Retirer cette image"
                      className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-slate-900/80 text-white flex items-center justify-center hover:bg-rose-600 transition-colors cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Active recording or transcribing banner */}
            {(isRecording || isTranscribing) && (
              <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 text-xs">
                {isRecording ? (
                  <>
                    <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-semibold">
                      <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                      <span>Écoute en cours · {formatDuration(recordingSeconds)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={stopVoiceRecording}
                      className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-[11px] cursor-pointer"
                    >
                      Terminer
                    </button>
                  </>
                ) : (
                  <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-medium">
                    <span className="inline-block w-3 h-3 border-2 border-[#159957]/30 border-t-[#159957] rounded-full animate-spin" />
                    <span>Transcription de votre message vocal...</span>
                  </div>
                )}
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files) {
                  addImageFiles(e.target.files);
                }
                e.target.value = '';
              }}
            />

            <div className="flex items-end gap-1.5">
              {/* Attach image */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isSending || pendingImages.length >= MAX_IMAGES_PER_MESSAGE}
                title="Joindre une image à analyser"
                aria-label="Joindre une image"
                className="h-[42px] w-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:text-[#159957] hover:border-[#159957] inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              >
                <ImagePlus className="w-4 h-4" />
              </button>

              {/* Document template shortcut */}
              <button
                type="button"
                onClick={handleInsertDocTemplate}
                disabled={isSending}
                title="Créer un document structuré"
                aria-label="Créer un document structuré"
                className="h-[42px] w-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:text-[#159957] hover:border-[#159957] inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              >
                <FileText className="w-4 h-4" />
              </button>

              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                onPaste={handlePaste}
                placeholder="Écrivez, collez une image ou parlez..."
                maxLength={6000}
                className="flex-1 min-h-[42px] max-h-32 resize-none px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#159957] focus:ring-2 focus:ring-[#159957]/20"
              />

              {/* Microphone button */}
              <button
                type="button"
                onClick={isRecording ? stopVoiceRecording : startVoiceRecording}
                disabled={isSending || isTranscribing}
                title={isRecording ? 'Arrêter le micro' : 'Dicter avec le microphone'}
                aria-label={isRecording ? 'Arrêter le micro' : 'Dicter avec le microphone'}
                className={`h-[42px] w-10 rounded-xl border inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0 ${
                  isRecording
                    ? 'bg-rose-600 border-rose-600 text-white hover:bg-rose-700'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:text-[#159957] hover:border-[#159957]'
                }`}
              >
                {isRecording ? (
                  <Square className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
              </button>

              {/* Send or Stop button */}
              {isSending ? (
                <button
                  type="button"
                  onClick={stopGeneration}
                  title="Arrêter la réponse"
                  aria-label="Arrêter la réponse"
                  className="h-[42px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim() && pendingImages.length === 0}
                  aria-label="Envoyer le message"
                  className="h-[42px] px-3.5 rounded-xl bg-[#159957] hover:bg-[#117E47] text-white inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              )}
            </div>
          </form>
        </section>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Ouvrir l’assistant pédagogique"
          className="h-12 pl-2 pr-4 rounded-2xl bg-[#159957] hover:bg-[#117E47] text-white font-semibold text-sm shadow-lg shadow-emerald-900/20 inline-flex items-center gap-2.5 transition-transform hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
        >
          <span className="w-8 h-8 rounded-xl overflow-hidden bg-[#159957] flex items-center justify-center shrink-0 border border-white/25">
            {logoError ? (
              <MessageSquare className="w-4 h-4" />
            ) : (
              <img
                src={ASSISTANT_LOGO_SRC}
                alt=""
                onError={() => setLogoError(true)}
                className="w-full h-full object-cover scale-[1.18]"
              />
            )}
          </span>
          <span>Assistant</span>
        </button>
      )}
    </div>
  );
};
