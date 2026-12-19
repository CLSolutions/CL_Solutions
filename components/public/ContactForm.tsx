'use client';

import { useState, type FormEvent } from 'react';

export function ContactForm() {
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus('submitting');
    setErrorMessage('');

    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = {
      companyName: String(formData.get('companyName') ?? '').trim(),
      contactEmail: String(formData.get('contactEmail') ?? '').trim(),
      service: String(formData.get('service') ?? '').trim(),
      details: String(formData.get('details') ?? '').trim(),
    };

    try {
      const response = await fetch('/api/public/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? 'No se pudo enviar la solicitud.');
      }

      form.reset();
      setStatus('success');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Error de conexión.');
      setStatus('error');
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-slate-200 bg-white p-6">
      <div>
        <label htmlFor="companyName" className="block text-sm font-medium text-slate-700">
          Nombre / Empresa *
        </label>
        <input
          id="companyName"
          name="companyName"
          type="text"
          required
          maxLength={150}
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="contactEmail" className="block text-sm font-medium text-slate-700">
          Correo Electrónico *
        </label>
        <input
          id="contactEmail"
          name="contactEmail"
          type="email"
          required
          maxLength={191}
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="service" className="block text-sm font-medium text-slate-700">
          Servicio de Interés
        </label>
        <select
          id="service"
          name="service"
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
        >
          <option value="Soporte Técnico">Soporte Técnico Especializado</option>
          <option value="Sistemas a Medida">Sistemas & Software a Medida</option>
          <option value="Redes y Cableado">Instalación de Redes y Cableado</option>
          <option value="Administración de Servidores">Administración de Servidores</option>
          <option value="Productos Ofimáticos">Venta de Productos Ofimáticos</option>
        </select>
      </div>

      <div>
        <label htmlFor="details" className="block text-sm font-medium text-slate-700">
          Detalles del Requerimiento *
        </label>
        <textarea
          id="details"
          name="details"
          rows={4}
          required
          maxLength={1000}
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
        />
      </div>

      {status === 'success' && (
        <p className="rounded bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Solicitud registrada correctamente. Nuestro equipo te contactará pronto.
        </p>
      )}
      {status === 'error' && (
        <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-800">{errorMessage}</p>
      )}

      <button
        type="submit"
        disabled={status === 'submitting'}
        className="w-full rounded-md bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
      >
        {status === 'submitting' ? 'Enviando...' : 'Enviar Solicitud'}
      </button>
    </form>
  );
}