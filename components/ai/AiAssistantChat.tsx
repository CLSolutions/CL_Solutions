'use client';

import { useState } from 'react';
import { Send, Sparkles } from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
}

export function AiAssistantChat({ roleLabel }: { roleLabel: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: `Hola, soy el Asistente de IA de CL Solutions para ${roleLabel}. ¿En qué te puedo ayudar hoy?`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    setError(null);
    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      sender: 'user',
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'No se pudo obtener respuesta del asistente.');
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          sender: 'assistant',
          text: data.reply,
        },
      ]);
    } catch {
      setError('Error de conexión con el servidor de IA.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="flex h-[560px] flex-col overflow-hidden rounded-2xl border border-brand-border bg-white shadow-sm">
      <div className="flex items-center gap-3 border-b border-brand-border bg-brand-navy px-6 py-4 text-white">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-sm font-bold">Asistente Inteligente CL Solutions</h2>
          <p className="text-xs text-white/75">Potenciado por Google Gemini</p>
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-6">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                m.sender === 'user'
                  ? 'bg-brand-navy text-white'
                  : 'border border-brand-border bg-brand-surface text-brand-navy'
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="text-xs font-medium text-brand-muted">
            Generando respuesta...
          </div>
        )}
      </div>

      {error && (
        <div className="border-t border-red-200 bg-red-50 px-6 py-2 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSend}
        className="flex items-center gap-3 border-t border-brand-border p-4"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Escribe tu consulta o solicita un informe..."
          aria-label="Mensaje para el asistente de IA"
          maxLength={1500}
          className="flex-1 rounded-xl border border-brand-border px-4 py-2.5 text-sm text-brand-navy focus:border-brand-accent focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Enviar mensaje"
          title="Enviar mensaje"
          className="inline-flex items-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-blue-hover disabled:opacity-50"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Enviar</span>
        </button>
      </form>
    </section>
  );
}