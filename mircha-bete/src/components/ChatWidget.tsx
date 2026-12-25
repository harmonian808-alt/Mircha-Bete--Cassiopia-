import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowUpRight,
  Building2,
  MessageSquare,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import {
  areaLabel,
  formatPrice,
  resolvePhotoUrl,
  safeLink,
  type Text,
} from '../i18n';
import type {
  ChatApiResponse,
  ChatMessage,
  ChatStats,
  Language,
  PropertyListing,
} from '../types';

interface ChatWidgetProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  lang: Language;
  onLanguageChange: (lang: Language) => void;
  t: Text;
  onSelectProperty: (property: PropertyListing) => void;
  pendingPrompt?: string | null;
  onPendingPromptConsumed?: () => void;
}

/**
 * Safe inline markdown renderer (bold + bullet lines) without dangerouslySetInnerHTML.
 */
function FormattedText({ text }: { text: string }) {
  const lines = text.split('\n');

  const renderInline = (line: string) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={idx} className="font-semibold text-[var(--mb-text)]">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  return (
    <div className="space-y-1.5 text-[14px] leading-relaxed break-words">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;
        const isBullet = /^[-*•]\s+/.test(line);
        if (isBullet) {
          return (
            <div key={idx} className="flex gap-2 pl-1">
              <span aria-hidden="true" className="text-[var(--mb-muted)] select-none">
                •
              </span>
              <span className="min-w-0 flex-1">
                {renderInline(line.replace(/^[-*•]\s+/, ''))}
              </span>
            </div>
          );
        }
        return <p key={idx}>{renderInline(line)}</p>;
      })}
    </div>
  );
}

function ChatPropertyCard({
  property,
  lang,
  t,
  onSelect,
}: {
  property: PropertyListing;
  lang: Language;
  t: Text;
  onSelect: (property: PropertyListing) => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const photo = resolvePhotoUrl(property.photo_url);
  const showPhoto = Boolean(photo) && !imgFailed;
  const link = safeLink(property.source_url);
  const typeLabel =
    property.property_type === 'apartment'
      ? t.apartment
      : property.property_type === 'condominium'
        ? t.condominium
        : property.property_type === 'house'
          ? t.house
          : property.property_type || 'Property';
  const title =
    property.bedrooms != null
      ? `${property.bedrooms}-BR ${typeLabel}`
      : typeLabel;
  const areaText = property.area ? areaLabel(property.area, lang) : t.unknown;

  return (
    <article className="overflow-hidden rounded-xl border border-[var(--mb-line)] bg-[var(--mb-surface)] transition-colors hover:border-[var(--mb-accent)]">
      {showPhoto ? (
        <div className="h-28 w-full overflow-hidden bg-[var(--mb-soft)]">
          <img
            src={photo}
            alt={title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        </div>
      ) : null}

      <div className="p-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h4 className="truncate text-[14px] font-semibold text-[var(--mb-text)]">
              {title}
            </h4>
            <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12px] text-[var(--mb-muted)]">
              <span>{areaText}</span>
              {property.size_m2 ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{property.size_m2} m²</span>
                </>
              ) : null}
              <span aria-hidden="true">·</span>
              <span>{property.source}</span>
            </p>
          </div>
          {!showPhoto && (
            <Building2
              size={16}
              className="mt-0.5 shrink-0 text-[var(--mb-muted)]"
              aria-hidden="true"
            />
          )}
        </div>

        <div className="mt-2.5 flex items-baseline justify-between gap-2 border-t border-[var(--mb-line)] pt-2.5">
          <p className="font-mono-num text-[14px] font-semibold text-[var(--mb-accent)]">
            {formatPrice(property.price_amount, property.currency || 'ETB')}
            <span className="ml-1 font-sans text-[11px] font-normal text-[var(--mb-muted)]">
              / {lang === 'am' ? 'ወር' : 'mo'}
            </span>
          </p>

          <div className="flex items-center gap-2.5 text-[12px]">
            <button
              type="button"
              onClick={() => onSelect(property)}
              className="cursor-pointer font-medium text-[var(--mb-text)] underline-offset-2 hover:text-[var(--mb-accent)] hover:underline whitespace-nowrap"
            >
              {t.view}
            </button>
            {link && (
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-[var(--mb-muted)] hover:text-[var(--mb-accent)] whitespace-nowrap"
                aria-label={t.source}
              >
                <ArrowUpRight size={13} />
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function StatsSummaryStrip({ stats, lang }: { stats: ChatStats; lang: Language }) {
  if (!stats.totalMatched) return null;
  const curr = stats.currency || 'ETB';
  return (
    <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-[var(--mb-muted)] tabular-nums">
      <span className="font-medium text-[var(--mb-text)]">
        {stats.totalMatched} {lang === 'am' ? 'ውጤቶች' : stats.totalMatched === 1 ? 'record' : 'records'}
      </span>
      {stats.medianPrice != null && (
        <>
          <span aria-hidden="true">·</span>
          <span>
            {lang === 'am' ? 'መካከለኛ' : 'Median'} {formatPrice(stats.medianPrice, curr)}
          </span>
        </>
      )}
      {stats.minPrice != null && stats.maxPrice != null && stats.minPrice !== stats.maxPrice && (
        <>
          <span aria-hidden="true">·</span>
          <span>
            {formatPrice(stats.minPrice, curr)} – {formatPrice(stats.maxPrice, curr)}
          </span>
        </>
      )}
    </div>
  );
}

export default function ChatWidget({
  isOpen,
  onOpenChange,
  lang,
  onLanguageChange,
  t,
  onSelectProperty,
  pendingPrompt,
  onPendingPromptConsumed,
}: ChatWidgetProps) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'intro',
      sender: 'bot',
      text: t.chatIntro,
      timestamp: Date.now(),
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync the intro greeting when switching language before the user chats
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'intro') {
        return [{ ...prev[0], text: t.chatIntro }];
      }
      return prev;
    });
  }, [t.chatIntro]);

  // Escape key closes side drawer & focus input on open
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    window.addEventListener('keydown', onKeyDown);
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 120);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [isOpen, onOpenChange]);

  // Auto-scroll to newest message
  useEffect(() => {
    if (!isOpen) return;
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, loading, isOpen]);

  // Auto-send prefilled prompt when triggered from a listing detail page
  useEffect(() => {
    if (isOpen && pendingPrompt && !loading) {
      const next = pendingPrompt;
      onPendingPromptConsumed?.();
      void sendMessage(next);
    }
  }, [isOpen, pendingPrompt, loading]);

  function resetChat() {
    setMessages([
      {
        id: 'intro',
        sender: 'bot',
        text: t.chatIntro,
        timestamp: Date.now(),
      },
    ]);
    setInput('');
  }

  async function sendMessage(rawText?: string) {
    const text = (rawText ?? input).trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      sender: 'user',
      text,
      timestamp: Date.now(),
    };

    const historyPayload = messages
      .filter((m) => m.id !== 'intro' && !m.isError)
      .slice(-6)
      .map((m) => ({
        role: m.sender === 'user' ? 'user' : 'assistant',
        content: m.text,
      }));

    setMessages((prev) => [...prev, userMsg]);
    if (!rawText) setInput('');
    setLoading(true);

    try {
      const response = await fetch('/api/v1/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          language: lang,
          history: historyPayload,
        }),
      });

      const data = (await response.json()) as Partial<ChatApiResponse> & {
        detail?: string;
      };

      if (!response.ok) {
        throw new Error(data.detail || t.chatError);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `b_${Date.now()}`,
          sender: 'bot',
          text: data.reply || t.chatError,
          listings: Array.isArray(data.listings) ? data.listings : undefined,
          stats: data.stats ?? null,
          criteria: data.criteria ?? null,
          timestamp: Date.now(),
        },
      ]);
    } catch (error) {
      const msg = error instanceof Error ? error.message : t.chatError;
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          sender: 'bot',
          text: msg === 'Failed to fetch' ? t.chatError : msg,
          isError: true,
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void sendMessage();
  }

  const showSuggestions = messages.length === 1 && !loading;

  return (
    <>
      {/* Backdrop when side panel is open */}
      <div
        aria-hidden="true"
        onClick={() => onOpenChange(false)}
        className={`mb-drawer-backdrop fixed inset-0 z-40 bg-black/35 backdrop-blur-[1px] ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Right-side sliding AI Drawer */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t.chatTitle}
        aria-hidden={!isOpen}
        className={`mb-drawer-panel fixed top-0 right-0 z-50 flex h-dvh w-full max-w-[440px] flex-col border-l border-[var(--mb-line)] bg-[var(--mb-bg)] text-[var(--mb-text)] shadow-2xl ${
          isOpen ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0 pointer-events-none'
        }`}
      >
        {/* Drawer Header */}
        <header className="flex items-start justify-between gap-3 border-b border-[var(--mb-line)] bg-[var(--mb-surface)] px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-display text-[19px] font-semibold leading-tight text-[var(--mb-text)]">
              {t.chatTitle}
            </h2>
            <p className="mt-0.5 text-[12px] text-[var(--mb-muted)]">
              {t.chatSubtitle}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={resetChat}
              title={t.chatClear}
              aria-label={t.chatClear}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--mb-line)] text-[var(--mb-muted)] transition-colors hover:bg-[var(--mb-soft)] hover:text-[var(--mb-text)]"
            >
              <RotateCcw size={15} />
            </button>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              title={t.chatClose}
              aria-label={t.chatClose}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--mb-line)] text-[var(--mb-text)] transition-colors hover:bg-[var(--mb-soft)]"
            >
              <X size={17} />
            </button>
          </div>
        </header>

        {/* Language Segmented Control */}
        <div className="flex items-center justify-between border-b border-[var(--mb-line)] bg-[var(--mb-surface)] px-5 py-2.5">
          <span className="text-[12px] text-[var(--mb-muted)]">
            {lang === 'am' ? 'ቋንቋ' : 'Response language'}
          </span>
          <div className="inline-flex rounded-lg bg-[var(--mb-soft)] p-0.5">
            <button
              type="button"
              onClick={() => onLanguageChange('en')}
              className={`cursor-pointer rounded-md px-3 py-1 text-[12px] font-medium transition-colors whitespace-nowrap ${
                lang === 'en'
                  ? 'bg-[var(--mb-surface)] text-[var(--mb-text)] shadow-xs'
                  : 'text-[var(--mb-muted)] hover:text-[var(--mb-text)]'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onLanguageChange('am')}
              className={`cursor-pointer rounded-md px-3 py-1 text-[12px] font-medium transition-colors whitespace-nowrap ${
                lang === 'am'
                  ? 'bg-[var(--mb-surface)] text-[var(--mb-text)] shadow-xs'
                  : 'text-[var(--mb-muted)] hover:text-[var(--mb-text)]'
              }`}
            >
              አማርኛ
            </button>
          </div>
        </div>

        {/* Message Scroll Area */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-5 py-4 space-y-4"
        >
          {messages.map((item) => (
            <div key={item.id} className="flex flex-col">
              <div
                className={`max-w-[92%] rounded-2xl px-4 py-3 ${
                  item.sender === 'user'
                    ? 'self-end rounded-br-sm bg-[var(--mb-accent)] text-[var(--mb-on-accent)]'
                    : item.isError
                      ? 'self-start rounded-bl-sm border border-[var(--mb-bad)]/40 bg-[var(--mb-surface)] text-[var(--mb-bad)]'
                      : 'self-start rounded-bl-sm border border-[var(--mb-line)] bg-[var(--mb-surface)] text-[var(--mb-text)]'
                }`}
              >
                {item.sender === 'user' ? (
                  <p className="text-[14px] leading-relaxed whitespace-pre-wrap break-words">
                    {item.text}
                  </p>
                ) : (
                  <FormattedText text={item.text} />
                )}
              </div>

              {item.sender === 'bot' && item.stats && (
                <StatsSummaryStrip stats={item.stats} lang={lang} />
              )}

              {item.sender === 'bot' && Array.isArray(item.listings) && item.listings.length > 0 && (
                <div className="mt-3 space-y-2.5">
                  <p className="text-[12px] font-medium text-[var(--mb-muted)]">
                    {t.chatMatches} ({item.listings.length})
                  </p>
                  {item.listings.map((property) => (
                    <ChatPropertyCard
                      key={property.id || property.source_url}
                      property={property}
                      lang={lang}
                      t={t}
                      onSelect={(p) => {
                        onSelectProperty(p);
                        onOpenChange(false);
                      }}
                    />
                  ))}
                </div>
              )}

              {item.sender === 'bot' &&
                Array.isArray(item.listings) &&
                item.listings.length === 0 &&
                item.stats?.totalMatched === 0 && (
                  <p className="mt-2 text-[12px] text-[var(--mb-muted)]">
                    {t.chatNoMatches}
                  </p>
                )}
            </div>
          ))}

          {showSuggestions && (
            <div className="pt-2">
              <p className="mb-2 text-[12px] font-medium text-[var(--mb-muted)]">
                {t.chatSuggestionsTitle}
              </p>
              <div className="flex flex-col gap-2">
                {t.chatSuggestions.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="cursor-pointer rounded-xl border border-[var(--mb-line)] bg-[var(--mb-surface)] px-3.5 py-2.5 text-left text-[13px] text-[var(--mb-text)] transition-colors hover:border-[var(--mb-accent)] hover:bg-[var(--mb-soft)]"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {loading && (
            <div className="self-start rounded-2xl rounded-bl-sm border border-[var(--mb-line)] bg-[var(--mb-surface)] px-4 py-3 text-[13px] text-[var(--mb-muted)]">
              {t.chatLoading}
            </div>
          )}
        </div>

        {/* Input Composer */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-[var(--mb-line)] bg-[var(--mb-surface)] p-4"
        >
          <div className="flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.chatPlaceholder}
              aria-label={t.chatPlaceholder}
              className="min-w-0 flex-1 rounded-xl border border-[var(--mb-line)] bg-[var(--mb-bg)] px-3.5 py-2.5 text-[14px] text-[var(--mb-text)] placeholder:text-[var(--mb-muted)] focus:border-[var(--mb-accent)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label={t.chatSend}
              className="inline-flex h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--mb-accent)] px-4 text-[13px] font-semibold text-[var(--mb-on-accent)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
            >
              <Send size={15} />
              <span className="hidden sm:inline">{t.chatSend}</span>
            </button>
          </div>
        </form>
      </aside>

      {/* Floating side-dock toggle button (hidden while drawer is open) */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          aria-label={t.askAi}
          className="fixed right-5 bottom-5 z-30 inline-flex h-12 cursor-pointer items-center gap-2 rounded-full bg-[var(--mb-accent)] px-5 text-[14px] font-semibold text-[var(--mb-on-accent)] shadow-lg transition-transform hover:scale-[1.03] active:scale-[0.98] whitespace-nowrap"
        >
          <MessageSquare size={17} />
          <span>{t.askAi}</span>
        </button>
      )}
    </>
  );
}
