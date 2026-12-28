import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

// Une clases de Tailwind y resuelve conflictos (la última gana)
export const cn = (...entradas) => twMerge(clsx(entradas))
