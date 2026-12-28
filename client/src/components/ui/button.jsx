import { Slot } from '@radix-ui/react-slot'
import { cva } from 'class-variance-authority'
import { cn } from '../../lib/utils'

// Botones del sistema: forma de pastilla, mismo alto y foco visible en todo el proyecto
const botonVariantes = cva(
  'inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variante: {
        principal: 'bg-neutral-900 text-white shadow-sm hover:bg-neutral-800 focus-visible:ring-neutral-900',
        acento: 'bg-[#dc2626] text-white shadow-sm hover:bg-[#b91c1c] focus-visible:ring-[#dc2626]',
        azul: 'bg-[#1d4ed8] text-white shadow-sm hover:bg-[#1e40af] focus-visible:ring-[#1d4ed8]',
        contorno: 'border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50 focus-visible:ring-neutral-400',
        fantasma: 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900',
        peligro: 'bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-600',
      },
      tamano: {
        normal: 'h-10 px-5',
        pequeno: 'h-8 px-3 text-xs',
        icono: 'size-10',
      },
    },
    defaultVariants: { variante: 'principal', tamano: 'normal' },
  },
)

export function Button({ className, variante, tamano, asChild = false, ...props }) {
  const Componente = asChild ? Slot : 'button'
  return <Componente className={cn(botonVariantes({ variante, tamano }), className)} {...props} />
}
