import { useState, useRef, useEffect } from "react";
import { getRouteApi } from "@tanstack/react-router";
import { useAuth } from "@/contexts/AuthContext";
import { ChatHistory } from "@/components/lider-ai/ChatHistory";
import { conversationTitle } from "@/lib/lider-ai-history";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { ChatMessage } from "@/components/lider-ai/ChatMessage";
import { ChatEmptyState } from "@/components/lider-ai/ChatEmptyState";
import { ChatInput } from "@/components/lider-ai/ChatInput";
import { TypingIndicator } from "@/components/lider-ai/TypingIndicator";
import { Lider, type LiderEstado } from "@/components/lider-ai/Lider";

type Msg = { role: "user" | "assistant"; content: string };

const CHAT_URL = "/api/lider-ai-chat";

async function streamChat({
  messages,
  onDelta,
  onDone,
  onError,
}: {
  messages: Msg[];
  onDelta: (t: string) => void;
  onDone: () => void;
  onError: (msg: string) => void;
}) {
  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) {
    onError("Sua sessão expirou. Entre novamente.");
    return;
  }

  const resp = await fetch(CHAT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ messages }),
  });

  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ error: "Erro de conexão" }));
    onError(err.error || "Erro ao conectar com a IA");
    return;
  }

  if (!resp.body) {
    onError("Sem resposta");
    return;
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });

    let nl: number;
    while ((nl = buf.indexOf("\n")) !== -1) {
      let line = buf.slice(0, nl);
      buf = buf.slice(nl + 1);
      if (line.endsWith("\r")) line = line.slice(0, -1);
      if (!line.startsWith("data: ")) continue;
      const json = line.slice(6).trim();
      if (json === "[DONE]") {
        onDone();
        return;
      }
      try {
        const p = JSON.parse(json);
        const c = p.choices?.[0]?.delta?.content;
        if (c) onDelta(c);
      } catch {
        /* partial */
      }
    }
  }
  onDone();
}

const route = getRouteApi("/lider-ai");

export default function LiderAIPage() {
  const { user } = useAuth();
  const conversationId = route.useSearch().c ?? null;
  const navigate = route.useNavigate();
  // The saved conversation whose messages are on screen; null while a new one has not been stored yet.
  const shownId = useRef<string | null>(null);
  const [opening, setOpening] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Use the inner scroll container so we don't bounce the whole page
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  // Opens the conversation the address names (from the history, a reload or the back button).
  useEffect(() => {
    if (conversationId === shownId.current) return;
    shownId.current = conversationId;
    setMessages([]);
    if (!conversationId) {
      setOpening(false);
      return;
    }
    const id = conversationId;
    setOpening(true);
    void supabase
      .from("ai_messages")
      .select("role, content")
      .eq("conversation_id", conversationId)
      .order("created_at")
      .order("id")
      .limit(1000)
      .then(({ data, error }) => {
        // Another conversation was opened meanwhile.
        if (shownId.current !== id) return;
        setOpening(false);
        if (error || data.length === 0) {
          toast.error("Não foi possível abrir essa conversa");
          shownId.current = null;
          void navigate({ to: ".", search: {}, replace: true });
          return;
        }
        setMessages(data.map((row) => ({ role: row.role === "user" ? "user" : "assistant", content: row.content })));
      });
  }, [conversationId, navigate]);

  const send = async (text: string) => {
    if (!text.trim() || loading || opening) return;
    const userMsg: Msg = { role: "user", content: text.trim() };
    const allMsgs = [...messages, userMsg];
    setMessages(allMsgs);
    setInput("");
    setLoading(true);

    // The history: a new conversation is named after its first question.
    let savedId = shownId.current;
    let saveFailed = false;
    if (user) {
      if (!savedId) {
        const { data, error } = await supabase
          .from("ai_conversations")
          .insert({ user_id: user.id, title: conversationTitle(userMsg.content) })
          .select("id")
          .single();
        if (error) saveFailed = true;
        else {
          savedId = data.id;
          shownId.current = savedId;
          void navigate({ to: ".", search: { c: savedId }, replace: true });
        }
      }
      if (savedId) {
        const { error } = await supabase
          .from("ai_messages")
          .insert({ conversation_id: savedId, user_id: user.id, role: "user", content: userMsg.content });
        if (error) saveFailed = true;
      }
    }
    const saveAnswer = async (content: string) => {
      if (user && savedId && content) {
        const { error } = await supabase
          .from("ai_messages")
          .insert({ conversation_id: savedId, user_id: user.id, role: "assistant", content });
        if (error) saveFailed = true;
        else await supabase.from("ai_conversations").update({ last_message_at: new Date().toISOString() }).eq("id", savedId);
      }
      if (saveFailed) toast.error("Esta conversa não foi guardada no histórico");
    };

    let assistantSoFar = "";
    const upsert = (chunk: string) => {
      assistantSoFar += chunk;
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant") {
          return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantSoFar } : m));
        }
        return [...prev, { role: "assistant", content: assistantSoFar }];
      });
    };

    await streamChat({
      messages: allMsgs,
      onDelta: upsert,
      onDone: () => {
        setLoading(false);
        if (assistantSoFar) setCelebrating(true);
        void saveAnswer(assistantSoFar);
      },
      onError: (msg) => {
        toast.error(msg);
        setLoading(false);
      },
    });
  };

  // The mascot celebrates a finished answer for two jumps, then rests.
  useEffect(() => {
    if (!celebrating) return;
    const timer = setTimeout(() => setCelebrating(false), 1600);
    return () => clearTimeout(timer);
  }, [celebrating]);

  const handleReset = () => {
    shownId.current = null;
    setOpening(false);
    setMessages([]);
    setInput("");
    void navigate({ to: ".", search: {} });
  };

  const history = (
    <ChatHistory
      activeId={conversationId}
      onSelect={(id) => void navigate({ to: ".", search: { c: id } })}
      onDeleted={(id) => {
        if (id === shownId.current) handleReset();
      }}
    />
  );

  const isEmpty = messages.length === 0 && !opening;
  const lastIsAssistant = messages[messages.length - 1]?.role === "assistant";
  const estado: LiderEstado = loading
    ? lastIsAssistant
      ? "respondendo"
      : "pensando"
    : celebrating
      ? "comemorando"
      : input.trim()
        ? "ouvindo"
        : "parado";

  return (
    <AppLayout>
      {/*
        Cancel out AppLayout's mobile p-4 so the chat goes edge-to-edge on mobile.
        Mobile height: 100dvh - mobile header (~65px) - bottom nav (~64px) - safe-areas.
        Desktop height: viewport minus footer breathing room.
      */}
      <div
        className="-m-4 md:m-0 flex flex-col"
        style={{
          height:
            "calc(100dvh - 65px - 64px - env(safe-area-inset-top) - env(safe-area-inset-bottom))",
        }}
      >
        <div className="md:h-[calc(100vh-7rem)] md:max-w-3xl md:mx-auto w-full flex flex-col flex-1 min-h-0">
          {/* Header — only when conversation has started */}
          {!isEmpty && (
            <header className="flex items-center justify-between gap-3 px-4 md:px-2 py-3 border-b md:border-b-0 bg-background/95 backdrop-blur md:bg-transparent md:backdrop-blur-none animate-in fade-in slide-in-from-top-2 duration-300 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <Lider estado={estado} tamanho={52} className="-my-1.5 drop-shadow-sm" />
                <div className="min-w-0">
                  <h1 className="font-heading font-bold text-base md:text-lg text-foreground leading-tight truncate">
                    LíderAI
                  </h1>
                  <p className="text-[11px] md:text-xs text-muted-foreground leading-tight truncate">
                    Seu assistente de liderança
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {history}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleReset}
                  disabled={loading}
                  className="text-muted-foreground hover:text-foreground gap-1.5 shrink-0"
                  aria-label="Nova conversa"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span className="hidden sm:inline text-xs">Nova conversa</span>
                </Button>
              </div>
            </header>
          )}
          {isEmpty && <div className="flex justify-end px-3 md:px-2 pt-2 shrink-0">{history}</div>}

          {/* Scrollable chat area */}
          <div
            ref={scrollContainerRef}
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain"
          >
            {isEmpty ? (
              <ChatEmptyState onSelectSuggestion={send} estado={estado} />
            ) : (
              <div className="space-y-5 md:space-y-6 px-4 md:px-2 py-4 pb-2">
                {messages.map((m, i) => (
                  <ChatMessage
                    key={i}
                    message={m}
                    isStreaming={loading && i === messages.length - 1 && m.role === "assistant"}
                  />
                ))}
                {opening && (
                  <div className="space-y-3" aria-label="Carregando a conversa">
                    <div className="ml-auto h-10 w-2/3 animate-pulse rounded-2xl bg-muted" />
                    <div className="h-24 w-5/6 animate-pulse rounded-2xl bg-muted" />
                  </div>
                )}
                {loading && !lastIsAssistant && <TypingIndicator />}
                <div ref={scrollEndRef} />
              </div>
            )}
          </div>

          {/* Input — sticky at bottom of chat container (not page-fixed) */}
          <div className="shrink-0 border-t md:border-t-0 bg-background/95 backdrop-blur md:bg-transparent md:backdrop-blur-none px-3 md:px-2 pt-2 pb-2 md:pt-4 md:pb-0">
            <ChatInput
              value={input}
              onChange={setInput}
              onSubmit={() => send(input)}
              loading={loading}
            />
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
