export interface PasswordRuleResult {
  id: 'length' | 'upper' | 'lower' | 'number' | 'symbol';
  label: string;
  met: boolean;
}

export interface PasswordValidationResult {
  valid: boolean;
  score: number; // 0..5
  rules: PasswordRuleResult[];
  errorMessage?: string;
}

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 200;

export function evaluatePasswordStrength(password: string): PasswordValidationResult {
  const rules: PasswordRuleResult[] = [
    {
      id: 'length',
      label: `Mínimo ${PASSWORD_MIN_LENGTH} caracteres`,
      met: password.length >= PASSWORD_MIN_LENGTH,
    },
    {
      id: 'upper',
      label: 'Al menos una letra mayúscula (A-Z)',
      met: /[A-Z]/.test(password),
    },
    {
      id: 'lower',
      label: 'Al menos una letra minúscula (a-z)',
      met: /[a-z]/.test(password),
    },
    {
      id: 'number',
      label: 'Al menos un número (0-9)',
      met: /\d/.test(password),
    },
    {
      id: 'symbol',
      label: 'Al menos un carácter especial (!@#$%...)',
      met: /[^A-Za-z0-9]/.test(password),
    },
  ];

  const score = rules.reduce((acc, rule) => acc + (rule.met ? 1 : 0), 0);
  const valid = score === rules.length && password.length <= PASSWORD_MAX_LENGTH;

  return {
    valid,
    score,
    rules,
    errorMessage: valid
      ? undefined
      : 'La contraseña debe tener al menos 8 caracteres, mayúscula, minúscula, número y carácter especial.',
  };
}