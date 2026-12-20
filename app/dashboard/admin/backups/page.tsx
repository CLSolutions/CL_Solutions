import { BackupManager } from '@/components/admin/BackupManager';

export default function AdminBackupsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-brand-navy">
          Copias de Seguridad
        </h1>
        <p className="mt-1 text-sm text-brand-muted">
          Genera y restaura respaldos cifrados de la base de datos con verificación de
          integridad AES-256-GCM.
        </p>
      </div>

      <BackupManager />
    </div>
  );
}