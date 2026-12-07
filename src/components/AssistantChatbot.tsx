import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  MessageSquare,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { httpJson } from '../utils/http';
import { FunctionGraphCard, GraphSpec } from './FunctionGraphCard';
import { MathContent } from './MathContent';

const AssistantMessageContent: React.FC<{ content: string }> = ({ content }) => {
  if (!content) return null;
  const blocks = content.split(/(```graph\s*[\s\S]*?```)/gi);
  return (
    <div className="space-y-2">
      {blocks.map((block, idx) => {
        const match = block.match(/^```graph\s*([\s\S]*?)```$/i);
        if (match) {
          try {
            const parsed = JSON.parse(match[1].trim()) as GraphSpec;
            if (parsed && Array.isArray(parsed.curves) && parsed.curves.length > 0) {
              return <FunctionGraphCard key={idx} spec={parsed} />;
            }
          } catch {
            // Fall through to plain MathContent if malformed JSON
          }
        }
        const trimmed = block.trim();
        if (!trimmed) return null;
        return <MathContent key={idx} content={trimmed} />;
      })}
    </div>
  );
};

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  createdAt: number;
}

interface AssistantChatbotProps {
  activeSection?: string;
}

export const AssistantChatbot: React.FC<AssistantChatbotProps> = ({ activeSection }) => {
  const { currentUser, getAuthHeaders } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [logoError, setLogoError] = useState(false);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  // Reset conversation when switching logged-in account
  useEffect(() => {
    setMessages([]);
    setInput('');
    setError(null);
    setIsOpen(false);
  }, [currentUser?.uid]);

  useEffect(() => {
    if (isOpen) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isSending, isOpen]);

  useEffect(() => {
    if (isOpen) {
      const timer = window.setTimeout(() => inputRef.current?.focus(), 120);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen]);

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

  const starterPrompts = useMemo(() => {
    if (currentUser?.role === 'student') {
      return [
        'Explique-moi le raisonnement par récurrence simplement',
        'Aide-moi à structurer une révision avant mon devoir',
        'Comment éviter les erreurs classiques en calcul ?',
      ];
    }
    if (currentUser?.role === 'teacher') {
      return [
        'Propose 3 exercices progressifs adaptés au niveau Terminale',
        'Comment débloquer un élève qui hésite sur une notion ?',
        'Rédige une fiche mémo synthétique pour la séance',
      ];
    }
    return [
      'Rédige un message de suivi bienveillant pour les parents',
      'Conseils pour organiser la semaine de révisions',
      'Comment analyser la progression des notions par classe ?',
    ];
  }, [currentUser?.role]);

  if (!currentUser) return null;

  const sendMessage = async (rawText?: string) => {
    const content = (rawText ?? input).trim();
    if (!content || isSending) return;

    setError(null);
    const userMsg: ChatMessage = {
      id: `${Date.now()}-u`,
      role: 'user',
      text: content,
      createdAt: Date.now(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (rawText === undefined) {
      setInput('');
    }
    setIsSending(true);

    try {
      const result = await httpJson('/api/chat', {
        method: 'POST',
        timeoutMs: 35000,
        retries: 0,
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          activeSection: activeSection || '',
        }),
      });

      if (!result.ok) {
        setError(
          (result.data.error as string | undefined) ||
            'Impossible d’obtenir une réponse pour le moment.'
        );
        return;
      }

      const replyText = String(result.data.reply || '').trim();
      if (!replyText) {
        setError('Réponse vide reçue du serveur.');
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-m`,
          role: 'model',
          text: replyText,
          createdAt: Date.now(),
        },
      ]);
    } catch (err) {
      const isTimeout = err instanceof Error && err.message === 'REQUEST_TIMEOUT';
      setError(
        isTimeout
          ? 'La réponse met trop de temps à arriver. Veuillez réessayer avec une question plus courte.'
          : 'Connexion au serveur interrompue. Vérifiez votre réseau et réessayez.'
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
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

  const handleReset = () => {
    if (isSending) return;
    setMessages([]);
    setError(null);
    setInput('');
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 print:hidden">
      {isOpen ? (
        <section
          aria-label="Assistant pédagogique"
          className="w-[calc(100vw-2rem)] sm:w-[420px] h-[min(590px,calc(100vh-5.5rem))] bg-white dark:bg-[#0D131C] border border-slate-200 dark:border-emerald-500/30 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <header className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#0A0E14] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-sky-500 text-white flex items-center justify-center shrink-0 overflow-hidden border border-slate-200 dark:border-slate-700">
                {logoError ? (
                  <MessageSquare className="w-4 h-4" />
                ) : (
                  <img
                    src="/assets/aistudio/image_178c58f8.png"
                    alt="Logo Assistant pédagogique"
                    referrerPolicy="no-referrer"
                    onError={() => setLogoError(true)}
                    className="w-full h-full object-cover"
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
                onClick={handleReset}
                disabled={isSending || messages.length === 0}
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
              <div className="space-y-4 py-2">
                <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/40 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                  Posez vos questions sur les cours, exercices, formules mathématiques ou méthodes de travail. Les formules sont automatiquement mises en forme.
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Suggestions de questions
                  </p>
                  <div className="space-y-1.5">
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
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                        isUser
                          ? 'bg-[#159957] text-white rounded-br-sm'
                          : 'bg-slate-100 dark:bg-slate-800/90 text-slate-900 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700 rounded-bl-sm'
                      }`}
                    >
                      {isUser ? (
                        <div className="whitespace-pre-wrap break-words">{msg.text}</div>
                      ) : (
                        <AssistantMessageContent content={msg.text} />
                      )}
                    </div>

                    {!isUser && (
                      <div className="mt-1 flex items-center gap-2 px-1">
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.text)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3 h-3 text-[#159957]" />
                              <span>Copié</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copier</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {isSending && (
              <div className="flex items-start">
                <div className="px-3.5 py-2.5 rounded-2xl rounded-bl-sm bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-300 flex items-center gap-2">
                  <span className="inline-block w-3.5 h-3.5 border-2 border-[#159957]/30 border-t-[#159957] rounded-full animate-spin" />
                  <span>Rédaction de la réponse...</span>
                </div>
              </div>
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
            className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D131C] shrink-0"
          >
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Posez votre question..."
                maxLength={4000}
                className="flex-1 min-h-[42px] max-h-28 resize-none px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#159957] focus:ring-2 focus:ring-[#159957]/20"
              />
              <button
                type="submit"
                disabled={isSending || !input.trim()}
                aria-label="Envoyer le message"
                className="h-[42px] px-3.5 rounded-xl bg-[#159957] hover:bg-[#117E47] text-white inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </section>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Ouvrir l’assistant pédagogique"
          className="h-12 pl-2.5 pr-4 rounded-2xl bg-[#159957] hover:bg-[#117E47] text-white font-semibold text-sm shadow-lg shadow-emerald-900/20 inline-flex items-center gap-2.5 transition-transform hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
        >
          <span className="w-7 h-7 rounded-xl overflow-hidden bg-sky-500 flex items-center justify-center shrink-0 border border-white/25">
            {logoError ? (
              <MessageSquare className="w-4 h-4" />
            ) : (
              <img
                src="/assets/aistudio/image_178c58f8.png"
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="w-full h-full object-cover"
              />
            )}
          </span>
          <span>Assistant</span>
        </button>
      )}
    </div>
  );
};
