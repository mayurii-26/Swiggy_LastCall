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
    'bg-[#FC8019] text-white hover:bg-[#E46D0D] active:bg-[#CF6108] border border-transparent shadow-[0_1px_2px_rgba(252,128,25,0.28)]',
  secondary:
    'bg-[#1F1D1A] text-white hover:bg-[#332F2A] border border-transparent',
  outline:
    'bg-white text-[#1F1D1A] border border-[#E8E3DC] hover:bg-[#FAF8F5] hover:border-[#D6CFC5]',
  ghost:
    'bg-transparent text-[#5E5A54] border border-transparent hover:bg-[#F3F0EB] hover:text-[#1F1D1A]',
  danger:
    'bg-white text-[#B42318] border border-[#F2C6C2] hover:bg-[#FEF3F2]',
  success:
    'bg-[#15803D] text-white hover:bg-[#166534] border border-transparent',
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-9.5 px-4 text-sm rounded-xl gap-2',
  lg: 'h-11 px-5 text-sm rounded-xl gap-2',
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
      className={`inline-flex items-center justify-center font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {leftIcon}
      {children}
      {rightIcon}
    </button>
  )
}
