import type { ComponentProps } from 'react';
import { buttonStyles, type ButtonVariant } from './button-styles.ts';

interface ButtonProps extends ComponentProps<'button'> {
  variant?: ButtonVariant;
}

export function Button({ variant, className = '', type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={`${buttonStyles(variant)} ${className}`} {...props} />;
}
