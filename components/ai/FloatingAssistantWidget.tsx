'use client';

import { useEffect, useRef, useState } from 'react';
import { X, Send, Sparkles, ChevronLeft } from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  timestamp: string;
}

function getCurrentTimeLabel(): string {
  return new Intl.DateTimeFormat('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());
}

const INITIAL_MESSAGE: ChatMessage = {
  id: 'welcome-1',
  sender: 'bot',
  text: '¡Hola! Soy el asistente virtual de CL Solutions. Para brindarte una atención personalizada, ¿aceptas nuestra política de privacidad y tratamiento de datos personales?',
  timestamp: getCurrentTimeLabel(),
};

function generateBotReply(userText: string): string {
  const normalized = userText.toLowerCase();

  if (normalized.includes('perfil') || normalized.includes('correo') || normalized.includes('documento')) {
    return 'Puedes actualizar tu nombre y correo electrónico desde "Mi Perfil" en el menú lateral. Por seguridad, la modificación del documento solo la realiza un Administrador de Sistemas.';
  }
  if (normalized.includes('contraseña') || normalized.includes('clave') || normalized.includes('acceso')) {
    return 'Si olvidaste tu contraseña o tu cuenta se bloqueó, utiliza la opción "¿Olvidaste tu contraseña?" en la pantalla de inicio de sesión para recibir un enlace seguro.';
  }
  if (normalized.includes('servicio') || normalized.includes('cotiz')) {
    return 'Puedes explorar nuestro portafolio en la sección "Servicios" o enviarnos una solicitud comercial desde "Contacto".';
  }
  if (normalized.includes('soporte') || normalized.includes('ayuda')) {
    return 'Estoy aquí para orientarte. También puedes consultar la sección "Ayuda" de tu panel o escribirnos desde el formulario de Contacto.';
  }

  return 'Gracias por tu mensaje. Actualmente estoy en modo de asistencia guiada. Puedo ayudarte con dudas sobre perfil, contraseñas, servicios o soporte técnico.';
}

export function FloatingAssistantWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [consentGiven, setConsentGiven] = useState<boolean | null>(null);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  function handleConsent(accepted: boolean) {
    setConsentGiven(accepted);
    const time = getCurrentTimeLabel();
    const userChoice: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: accepted ? 'Sí' : 'No',
      timestamp: time,
    };
    const botReply: ChatMessage = {
      id: `bot-${Date.now() + 1}`,
      sender: 'bot',
      text: accepted
        ? '¡Perfecto! ¿En qué puedo ayudarte hoy? Puedes preguntarme sobre tu perfil, acceso, servicios o soporte.'
        : 'Sin problema. Puedes continuar navegando en el portal o contactarnos directamente desde la sección de Contacto.',
      timestamp: time,
    };
    setMessages((prev) => [...prev, userChoice, botReply]);
  }

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;

    const time = getCurrentTimeLabel();
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: time,
    };
    const botMsg: ChatMessage = {
      id: `bot-${Date.now() + 1}`,
      sender: 'bot',
      text: generateBotReply(trimmed),
      timestamp: time,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput('');
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {isOpen && (
        <section
          role="dialog"
          aria-label="Asistente virtual de CL Solutions"
          className="flex h-[480px] w-[340px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-brand-border bg-white shadow-2xl"
        >
          {/* Header */}
          <header className="flex items-center justify-between bg-brand-navy px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Minimizar asistente"
                className="rounded-lg p-1 text-white/80 transition hover:bg-white/10 hover:text-white"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-blue text-white ring-2 ring-white/25">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-bold leading-tight">Asistente CL</p>
                <p className="text-[11px] text-white/75">Asistente virtual corporativo</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Cerrar asistente"
              className="rounded-lg p-1 text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </header>

          {/* Mensajes */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 px-4 py-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.sender === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                {msg.sender === 'bot' && (
                  <span className="mb-1 text-[11px] font-medium text-slate-500">
                    Asistente CL
                  </span>
                )}
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${
                    msg.sender === 'user'
                      ? 'bg-brand-navy text-white'
                      : 'bg-white text-slate-800 border border-slate-200'
                  }`}
                >
                  <p>{msg.text}</p>
                  <p
                    className={`mt-1 text-right text-[10px] ${
                      msg.sender === 'user' ? 'text-white/70' : 'text-slate-400'
                    }`}
                  >
                    {msg.timestamp}
                  </p>
                </div>
              </div>
            ))}

            {consentGiven === null && (
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleConsent(true)}
                  className="rounded-full border border-slate-300 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-brand-navy hover:text-brand-navy"
                >
                  Sí
                </button>
                <button
                  type="button"
                  onClick={() => handleConsent(false)}
                  className="rounded-full border border-slate-300 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-brand-navy hover:text-brand-navy"
                >
                  No
                </button>
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={handleSend}
            className="flex items-center gap-2 border-t border-slate-200 bg-white px-3 py-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Estamos a su disposición para ayudarle"
              aria-label="Escribe tu mensaje"
              className="flex-1 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-brand-blue"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Enviar mensaje"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-navy text-white transition hover:bg-brand-blue disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>

          {/* Footer */}
          <div className="border-t border-slate-100 bg-slate-50 py-1.5 text-center text-[10px] text-slate-400">
            CL Solutions · Asistencia inteligente
          </div>
        </section>
      )}

      {/* Botón flotante circular */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? 'Cerrar asistente virtual' : 'Abrir asistente virtual'}
        title="Asistente virtual CL Solutions"
        className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-navy text-white shadow-lg ring-2 ring-white transition hover:scale-105 hover:bg-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-accent"
      >
        {isOpen ? (
          <X className="h-6 w-6" aria-hidden="true" />
        ) : (
          <Sparkles className="h-6 w-6" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}