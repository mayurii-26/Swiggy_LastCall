import type { ButtonHTMLAttributes, ReactNode } from 'react'

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success'
type ButtonSize = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  leftIcon?: ReactNode
  rightIcon?: ReactNode
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#FC8019] text-white hover:bg-[#E06D0C] active:bg-[#CF6108] border border-transparent shadow-[0_2px_8px_rgba(252,128,25,0.32)] hover:shadow-[0_4px_14px_rgba(252,128,25,0.42)]',
  secondary:
    'bg-[#1C1C1C] text-white hover:bg-[#333] border border-transparent shadow-sm',
  outline:
    'bg-white text-[#1C1C1C] border border-[#E9E2D8] hover:bg-[#F8F4F0] hover:border-[#D6CFC5]',
  ghost:
    'bg-transparent text-[#686B76] border border-transparent hover:bg-[#F8F4F0] hover:text-[#1C1C1C]',
  danger:
    'bg-white text-[#B42318] border border-[#F2C6C2] hover:bg-[#FEF3F2]',
  success:
    'bg-[#0F8A65] text-white hover:bg-[#0A6B4E] border border-transparent shadow-sm',
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3.5 text-xs rounded-xl gap-1.5',
  md: 'h-10 px-4.5 text-sm rounded-xl gap-2',
  lg: 'h-12 px-6 text-sm rounded-2xl gap-2',
}

export function Button({
  variant = 'primary',
  size = 'md',
  leftIcon,
  rightIcon,
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center font-bold transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap active:scale-[0.98] ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {leftIcon}
      {children}
      {rightIcon}
    </button>
  )
}
