import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { useStore } from '../../context/StoreContext'
import useTitle from '../../hooks/useTitle'

export default function Login() {
  useTitle('Admin sign in | Crochet By Balki')
  const { admin, login, settings } = useStore()
  const nav = useNavigate()

  const [e, setE] = useState('')
  const [p, setP] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  if (admin) return <Navigate to="/admin" replace />

  const submit = async ev => {
    ev.preventDefault()
    setBusy(true)
    setErr('')

    try {
      await login(e.trim(), p)
      nav('/admin')
    } catch (x) {
      setErr(x.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-screen place-items-center p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-sm space-y-4 rounded-3xl bg-card p-8 text-center"
      >
        <span className="mx-auto grid size-14 place-items-center overflow-hidden rounded-full border border-dashed border-[#c9827c] bg-[#fdf6f0] p-1">
          <img src="/logo.jpg" alt="" className="size-full rounded-full object-contain" />
        </span>

        <h1 className="text-2xl">Admin sign in</h1>
        <p className="text-sm text-ink/60">{settings.businessName}</p>

        <input
          id="admin-email"
          name="email"
          className="input"
          type="email"
          placeholder="Email"
          value={e}
          onChange={x => setE(x.target.value)}
          autoComplete="username"
          aria-label="Email"
        />

        <div className="relative">
          <input
            id="admin-password"
            name="password"
            className="input pr-12"
            type={showPassword ? 'text' : 'password'}
            placeholder="Password"
            value={p}
            onChange={x => setP(x.target.value)}
            autoComplete="current-password"
            aria-label="Password"
          />

          <button
            type="button"
            onClick={() => setShowPassword(prev => !prev)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-ink/50 transition-colors hover:text-ink"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            title={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        </div>

        {err && (
          <p role="alert" className="text-sm text-[#a6544a]">
            {err}
          </p>
        )}

        <button className="btn btn-pri w-full" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  )
}