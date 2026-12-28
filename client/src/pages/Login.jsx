import { Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { api } from '../api'
import { marca } from '../config'

export default function Login() {
  const navegar = useNavigate()
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [verClave, setVerClave] = useState(false)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  // Si ya hay una sesión válida, no hace falta volver a entrar
  useEffect(() => {
    api('/api/auth/sesion')
      .then(() => navegar('/', { replace: true }))
      .catch(() => {})
  }, [navegar])

  async function entrar(e) {
    e.preventDefault()
    setError('')
    setEnviando(true)
    try {
      await api('/api/auth/login', { metodo: 'POST', cuerpo: { correo, clave } })
      navegar('/', { replace: true })
    } catch (err) {
      setError(err.status ? err.message : 'No hay conexión con el servidor. Inténtalo de nuevo.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="flex min-h-screen">
      <section className="relative hidden flex-1 flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-marino-900 via-marino-800 to-marino-700 p-12 text-white lg:flex">
        <div className="absolute inset-y-0 left-0 w-1.5 bg-rojo" />
        <div className="flex h-44 w-14 flex-col overflow-hidden rounded-full border-2 border-white/40 bg-white shadow-2xl">
          <div className="h-1/3 bg-rojo" />
          <div className="h-1/3 bg-azul" />
          <div className="h-1/3 bg-rojo" />
        </div>
        <p className="mt-6 text-4xl font-bold tracking-wide">{marca.nombre.toUpperCase()}</p>
        <p className="text-xs tracking-[0.45em] text-slate-300">{marca.subtitulo.toUpperCase()}</p>
        <p className="mt-16 max-w-sm text-center text-2xl font-semibold italic">{marca.eslogan}</p>
        <div className="absolute bottom-10 h-px w-24 bg-rojo" />
      </section>

      <section className="flex flex-1 items-center justify-center bg-white p-8">
        <form onSubmit={entrar} className="w-full max-w-sm">
          <h1 className="text-3xl font-bold text-marino-900">Bienvenido</h1>
          <p className="mt-2 text-slate-500">Entra a tu cuenta para administrar tu barbería.</p>

          <label className="mt-8 block text-sm font-medium text-slate-700" htmlFor="correo">Correo</label>
          <div className="mt-1 flex items-center gap-2 rounded-lg border border-slate-300 px-3 focus-within:border-azul focus-within:ring-2 focus-within:ring-azul/20">
            <Mail size={18} className="text-slate-400" />
            <input
              id="correo"
              type="text" inputMode="email"
              required
              autoComplete="username"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              placeholder="tu@correo.com"
              className="w-full py-2.5 text-slate-900 outline-none placeholder:text-slate-400"
            />
          </div>

          <label className="mt-5 block text-sm font-medium text-slate-700" htmlFor="clave">Contraseña</label>
          <div className="mt-1 flex items-center gap-2 rounded-lg border border-slate-300 px-3 focus-within:border-azul focus-within:ring-2 focus-within:ring-azul/20">
            <Lock size={18} className="text-slate-400" />
            <input
              id="clave"
              type={verClave ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={clave}
              onChange={(e) => setClave(e.target.value)}
              placeholder="••••••••"
              className="w-full py-2.5 text-slate-900 outline-none placeholder:text-slate-400"
            />
            <button type="button" onClick={() => setVerClave((v) => !v)} className="text-slate-400 hover:text-slate-600" aria-label="Mostrar contraseña">
              {verClave ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <div className="mt-4 flex items-center justify-between text-sm">
            <span />
            <a href="#" className="font-medium text-rojo hover:underline">¿Olvidaste tu contraseña?</a>
          </div>

          {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700 ring-1 ring-red-200">{error}</p>}

          <button
            type="submit"
            disabled={enviando}
            className="mt-6 w-full rounded-lg bg-neutral-950 py-3 font-semibold text-white shadow hover:bg-neutral-800 disabled:opacity-60"
          >
            {enviando ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
      </section>
    </div>
  )
}
