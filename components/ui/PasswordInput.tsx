'use client';

import { useState } from 'react';
import { evaluatePasswordStrength } from '@/lib/auth/password-policy';

interface PasswordInputProps {
  id: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  disabled?: boolean;
  showStrengthMeter?: boolean;
  className?: string;
}

const STRENGTH_LABELS = ['Muy débil', 'Débil', 'Regular', 'Media', 'Fuerte', 'Muy fuerte'];
const STRENGTH_COLORS = [
  'bg-red-500',
  'bg-red-500',
  'bg-orange-500',
  'bg-yellow-500',
  'bg-blue-500',
  'bg-emerald-500',
];

export function PasswordInput({
  id,
  name,
  value,
  onChange,
  placeholder = '••••••••',
  autoComplete,
  required = true,
  disabled = false,
  showStrengthMeter = false,
  className = '',
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const strength = showStrengthMeter ? evaluatePasswordStrength(value) : null;

  return (
    <div className="space-y-2">
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          className={`w-full pr-16 ${className}`}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          disabled={disabled}
          aria-label={visible ? 'Ocultar contraseña' : 'Ver contraseña'}
          className="absolute inset-y-0 right-0 flex items-center px-3 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          {visible ? 'Ocultar' : 'Ver'}
        </button>
      </div>

      {showStrengthMeter && strength && value.length > 0 && (
        <div className="space-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-600">Robustez:</span>
            <span className="font-medium text-slate-800">
              {STRENGTH_LABELS[strength.score]}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full transition-all duration-200 ${STRENGTH_COLORS[strength.score]}`}
              style={{ width: `${(strength.score / 5) * 100}%` }}
            />
          </div>
          <ul className="space-y-0.5 text-slate-600">
            {strength.rules.map((rule) => (
              <li
                key={rule.id}
                className={rule.met ? 'text-emerald-700' : 'text-slate-500'}
              >
                {rule.met ? '✓' : '○'} {rule.label}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}