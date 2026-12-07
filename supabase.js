import { createClient } from '@supabase/supabase-js'

// Limpia espacios, saltos de línea y rutas de más que se cuelan al copiar en Vercel
const url = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '')
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()

export const configured = Boolean(url && key)
export const supabase = configured ? createClient(url, key) : null
