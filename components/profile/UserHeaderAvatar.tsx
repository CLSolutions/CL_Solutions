'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

interface UserHeaderAvatarProps {
  fullName: string;
  subtitle: string;
  initialAvatarUrl: string | null;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

async function resizeImageToDataUrl(file: File, size = 128): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo inicializar el canvas.'));
          return;
        }

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        const dataUrl = canvas.toDataURL('image/webp', 0.85);
        resolve(dataUrl);
      } catch (e) {
        reject(e);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No se pudo leer la imagen seleccionada.'));
    };

    img.src = objectUrl;
  });
}

export function UserHeaderAvatar({
  fullName,
  subtitle,
  initialAvatarUrl,
}: UserHeaderAvatarProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialAvatarUrl);
  const [uploading, setUploading] = useState(false);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      alert('Solo se permiten imágenes JPG, PNG o WebP.');
      e.target.value = '';
      return;
    }

    setUploading(true);
    try {
      const dataUrl = await resizeImageToDataUrl(file, 128);
      const res = await fetch('/api/profile/avatar', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatarUrl: dataUrl }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error ?? 'No se pudo guardar la imagen.');
        return;
      }

      setAvatarUrl(data.avatarUrl);
      router.refresh();
    } catch {
      alert('Error de conexión al subir la imagen.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  return (
    <div className="flex items-center gap-3">
      <div className="hidden text-right sm:block">
        <p className="text-sm font-semibold leading-tight text-white">{fullName}</p>
        <p className="text-[11px] uppercase tracking-wider text-white/70">{subtitle}</p>
      </div>

      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={uploading}
        title="Cambiar foto de perfil"
        className="group relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-white/15 ring-1 ring-white/25 transition hover:ring-white/60 disabled:opacity-60"
      >
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={fullName}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-xs font-bold text-white">
            {getInitials(fullName)}
          </span>
        )}
        <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-[9px] font-semibold text-white opacity-0 transition group-hover:opacity-100">
          {uploading ? '...' : 'Subir'}
        </span>
      </button>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
}