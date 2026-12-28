export type ButtonVariant = 'primary' | 'secondary' | 'danger';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-primary border-primary',
  secondary: 'bg-surface border-accent',
  danger: 'bg-danger border-danger',
};

/** Shared by buttons and by links that look like buttons. */
export function buttonStyles(variant: ButtonVariant = 'primary'): string {
  return `inline-flex min-h-12 items-center justify-center gap-2 rounded-control border px-4 py-2 text-center text-base font-semibold text-text transition active:scale-[0.98] disabled:opacity-60 ${VARIANTS[variant]}`;
}
