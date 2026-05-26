"use client";

import { useState, useRef, useEffect, useTransition } from "react";
import { MessageSquare, X, Send, Bot, User, Sparkles, Loader2, Minimize2 } from "lucide-react";

interface Message {
  role: "user" | "ai";
  content: string;
  provider?: string;
  latencyMs?: number;
}

export function AiChatWindow() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isPending]);

  async function handleSend() {
    const trimmed = input.trim();
    if (!trimmed || isPending) return;

    const userMessage: Message = { role: "user", content: trimmed };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");

    startTransition(async () => {
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId: sessionId ?? undefined,
            message: trimmed,
          }),
        });

        if (!res.ok) {
          const errPayload = await res.json().catch(() => ({}));
          const msg =
            res.status === 503
              ? "Todos os provedores de IA estão sobrecarregados. Tente novamente em instantes."
              : errPayload?.error || "Desculpe, tive um problema técnico. Pode repetir?";
          setMessages((prev) => [...prev, { role: "ai", content: msg }]);
          return;
        }

        const data = await res.json();
        if (data.sessionId) setSessionId(data.sessionId);

        let text: string = data.content || "";

        // Suporte ao marcador de navegação legado [[NAV:/caminho]]
        const navMatch = text.match(/\[\[NAV:(.*?)\]\]/);
        if (navMatch && navMatch[1]) {
          const path = navMatch[1];
          text = text.replace(/\[\[NAV:.*?\]\]/g, "").trim();
          setTimeout(() => {
            window.location.href = path;
          }, 1500);
        }

        setMessages((prev) => [
          ...prev,
          {
            role: "ai",
            content: text,
            provider: data.provider,
            latencyMs: data.latencyMs,
          },
        ]);
      } catch (err) {
        setMessages((prev) => [
          ...prev,
          { role: "ai", content: "Sem conexão com o servidor. Verifique sua rede e tente novamente." },
        ]);
      }
    });
  }

  return (
    <>
      {/* Floating Trigger Button */}
      <button
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-6 right-6 z-50 p-4 rounded-2xl bg-indigo-600 text-white shadow-2xl shadow-indigo-600/40 hover:scale-110 active:scale-95 transition-all duration-300 group ${
          isOpen ? "translate-y-20 opacity-0 pointer-events-none" : "translate-y-0 opacity-100"
        }`}
      >
        <div className="absolute inset-0 rounded-2xl bg-white/20 animate-ping group-hover:block hidden" />
        <Sparkles className="w-6 h-6 animate-pulse" />
      </button>

      {/* Chat Sidebar/Drawer */}
      <div
        className={`fixed top-0 right-0 h-full z-[60] transition-all duration-500 ease-out flex ${
          isOpen ? "w-full md:w-[450px] translate-x-0" : "w-0 translate-x-full"
        }`}
      >
        {/* Backdrop for mobile */}
        {isOpen && (
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm md:hidden"
            onClick={() => setIsOpen(false)}
          />
        )}

        {/* The Window Content */}
        <div className="relative h-full w-full bg-neutral-900/80 backdrop-blur-2xl border-l border-white/10 flex flex-col shadow-[-20px_0_50px_-15px_rgba(0,0,0,0.5)] overflow-hidden">
          {/* Header */}
          <div className="p-6 border-b border-white/10 flex items-center justify-between bg-white/5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                <Bot className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-white tracking-tight">AnyAI</h3>
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[10px] text-emerald-400 font-medium uppercase tracking-wider">
                    Online e Prestativo
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-2 hover:bg-white/10 rounded-lg text-neutral-400 transition-colors"
            >
              <Minimize2 className="w-5 h-5" />
            </button>
          </div>

          {/* Messages Area */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar"
          >
            {messages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-50">
                <div className="p-4 rounded-full bg-white/5">
                  <MessageSquare className="w-8 h-8 text-indigo-400" />
                </div>
                <div>
                  <p className="text-white font-medium">Olá! Eu sou o AnyAI.</p>
                  <p className="text-xs text-neutral-400">Como posso ajudar na sua jornada hoje?</p>
                </div>
              </div>
            )}

            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300 ${
                  m.role === "user" ? "flex-row-reverse" : ""
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    m.role === "user" ? "bg-neutral-800" : "bg-indigo-600"
                  }`}
                >
                  {m.role === "user" ? (
                    <User className="w-4 h-4 text-neutral-400" />
                  ) : (
                    <Bot className="w-4 h-4 text-white" />
                  )}
                </div>
                <div
                  className={`max-w-[80%] p-3.5 rounded-2xl text-sm leading-relaxed ${
                    m.role === "user"
                      ? "bg-neutral-800 text-neutral-200 rounded-tr-none"
                      : "bg-indigo-600/10 border border-indigo-500/20 text-neutral-100 rounded-tl-none"
                  }`}
                >
                  <div className="whitespace-pre-wrap">{m.content}</div>
                  {m.role === "ai" && m.provider && (
                    <div className="mt-2 pt-2 border-t border-white/5 flex items-center gap-2 text-[10px] text-neutral-500 uppercase tracking-wider">
                      <span>via {m.provider}</span>
                      {m.latencyMs != null && <span>· {m.latencyMs}ms</span>}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isPending && (
              <div className="flex gap-3 animate-pulse">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-white" />
                </div>
                <div className="bg-white/5 border border-white/10 p-3 rounded-2xl rounded-tl-none flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                  <span className="text-xs text-neutral-400">AnyAI está pensando...</span>
                </div>
              </div>
            )}
          </div>

          {/* Input Area */}
          <div className="p-6 border-t border-white/10 bg-black/20">
            <div className="relative group">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                placeholder="Pergunte qualquer coisa..."
                className="w-full bg-white/5 border border-white/10 focus:border-indigo-500/50 rounded-xl px-4 py-3 pr-12 text-sm text-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all placeholder:text-neutral-500"
              />
              <button
                onClick={handleSend}
                disabled={isPending || !input.trim()}
                className="absolute right-2 top-2 p-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[10px] text-center text-neutral-500 mt-4 leading-relaxed">
              AnyAI pode cometer erros. Verifique informações importantes.
            </p>
          </div>
        </div>
      </div>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.2);
        }
      `}</style>
    </>
  );
}
