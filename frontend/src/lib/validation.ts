const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateName(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) return 'Name is required';
  if (trimmed.length > 120) return 'Name must be at most 120 characters';
  return null;
}

export function validateEmail(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) return 'Email is required';
  if (trimmed.length > 255 || !EMAIL_PATTERN.test(trimmed)) return 'Enter a valid email address';
  return null;
}

export function validatePassword(
  value: string,
  options: { minLength?: number; requiredMessage?: string } = {},
): string | null {
  if (value.length === 0) return options.requiredMessage ?? 'Password is required';
  if (options.minLength !== undefined && value.length < options.minLength) {
    return `Password must be at least ${options.minLength} characters`;
  }
  if (value.length > 128) return 'Password must be at most 128 characters';
  return null;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter((part) => part.length > 0);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return (first + last).toUpperCase() || '?';
}

export function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}
