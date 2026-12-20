'use client';

import { useRef, useState } from 'react';
import { Download, Upload, ShieldCheck, AlertTriangle, CheckCircle2 } from 'lucide-react';

const MAX_FILE_SIZE_BYTES = 5_000_000;

interface FeedbackState {
  type: 'success' | 'error' | 'info';
  message: string;
}

export function BackupManager() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);

  async function handleDownloadBackup() {
    setFeedback(null);
    setDownloading(true);

    try {
      const res = await fetch('/api/admin/backup', { method: 'GET' });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setFeedback({
          type: 'error',
          message: data.error ?? 'No se pudo generar la copia de seguridad.',
        });
        return;
      }

      const blob = await res.blob();
      const disposition = res.headers.get('Content-Disposition') ?? '';
      const match = disposition.match(/filename="([^"]+)"/);
      const fileName =
        match?.[1] ??
        `respaldo-seguro-cl-solutions-${new Date().toISOString().slice(0, 10)}.clbak.json`;

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);

      setFeedback({
        type: 'success',
        message: `Copia de seguridad cifrada descargada correctamente: ${fileName}`,
      });
    } catch {
      setFeedback({
        type: 'error',
        message: 'Error de conexión al generar la copia de seguridad.',
      });
    } finally {
      setDownloading(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setFeedback(null);
    const file = e.target.files?.[0] ?? null;

    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setSelectedFile(null);
      setFeedback({
        type: 'error',
        message: 'El archivo excede el tamaño máximo permitido (5 MB).',
      });
      return;
    }

    setSelectedFile(file);
  }

  async function handleRestoreBackup() {
    if (!selectedFile) return;

    const confirmed = window.confirm(
      '¿Confirmas restaurar este respaldo cifrado? Los registros coincidentes de roles y productos serán actualizados de forma idempotente.'
    );
    if (!confirmed) return;

    setFeedback(null);
    setRestoring(true);

    try {
      const rawContent = await selectedFile.text();
      const res = await fetch('/api/admin/backup/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: rawContent,
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: data.error ?? 'No se pudo restaurar la copia de seguridad.',
        });
        return;
      }

      setFeedback({
        type: 'success',
        message: `Restauración completada: ${data.restored?.roles ?? 0} roles y ${data.restored?.products ?? 0} productos procesados.`,
      });
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch {
      setFeedback({
        type: 'error',
        message: 'Error de conexión o archivo inválido al restaurar el respaldo.',
      });
    } finally {
      setRestoring(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Generación de respaldo */}
        <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-navy/10 text-brand-navy">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-brand-navy">
                Generar copia de seguridad cifrada
              </h2>
              <p className="mt-1 text-sm text-brand-muted">
                Exporta roles, productos y metadatos de usuarios cifrados con{' '}
                <strong>AES-256-GCM</strong>. Por seguridad, no incluye contraseñas ni
                secretos 2FA.
              </p>
            </div>
          </div>

          <div className="mt-6">
            <button
              type="button"
              onClick={handleDownloadBackup}
              disabled={downloading}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-navy px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-blue disabled:opacity-60"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{downloading ? 'Generando respaldo...' : 'Descargar respaldo (.clbak.json)'}</span>
            </button>
          </div>
        </section>

        {/* Restauración de respaldo */}
        <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-brand-navy">
                Restaurar desde copia de seguridad
              </h2>
              <p className="mt-1 text-sm text-brand-muted">
                Sube un archivo <strong>.clbak.json</strong> generado por este portal. Se
                validará su firma de integridad antes de aplicar cambios.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.clbak.json,application/json"
              onChange={handleFileChange}
              aria-label="Seleccionar archivo de copia de seguridad cifrada"
              className="block w-full rounded-lg border border-brand-border bg-brand-surface px-3 py-2 text-xs text-brand-navy file:mr-3 file:rounded-md file:border-0 file:bg-brand-navy file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-brand-blue"
            />

            <button
              type="button"
              onClick={handleRestoreBackup}
              disabled={!selectedFile || restoring}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-blue-hover disabled:opacity-50"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>{restoring ? 'Restaurando...' : 'Validar y restaurar respaldo'}</span>
            </button>
          </div>
        </section>
      </div>

      {feedback && (
        <div
          role="alert"
          className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : feedback.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-blue-200 bg-blue-50 text-blue-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}
    </div>
  );
}