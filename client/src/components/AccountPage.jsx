import { useState } from 'react'
import { BriefcaseBusiness, LockKeyhole, Sparkles } from 'lucide-react'

export default function AccountPage({
  mode,
  busy,
  error,
  notice,
  onModeChange,
  onSubmit,
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    onSubmit({ email, password })
  }

  return (
    <main className="account-page">
      <a className="brand account-brand" href="/" aria-label="JobTrack">
        <span className="brand-mark"><BriefcaseBusiness size={19} strokeWidth={2.2} /></span>
        <span>jobtrack<span className="brand-period">.</span></span>
      </a>
      <section className="account-card">
        <div className="account-emblem"><Sparkles size={20} /></div>
        <span className="eyebrow">YOUR CAREER, IN ONE PLACE</span>
        <h1>{mode === 'register' ? 'Create your account' : 'Welcome back'}</h1>
        <p className="account-intro">
          {mode === 'register'
            ? 'Set up a private space for your job search.'
            : 'Sign in to pick up where you left off.'}
        </p>
        <form className="account-form" onSubmit={handleSubmit}>
          <label>
            Email address
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              maxLength={254}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={mode === 'register' ? 'At least 10 characters' : 'Your password'}
              minLength={mode === 'register' ? 10 : undefined}
              maxLength={72}
              required
            />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          {notice && <p className="account-notice" role="status">{notice}</p>}
          <button className="button button-primary account-submit" type="submit" disabled={busy}>
            <LockKeyhole size={15} />
            {busy ? 'Please wait…' : mode === 'register' ? 'Create account' : 'Sign in'}
          </button>
        </form>
        <p className="account-switch">
          {mode === 'register' ? 'Already have an account?' : 'New to JobTrack?'}
          <button type="button" onClick={() => onModeChange(mode === 'register' ? 'login' : 'register')}>
            {mode === 'register' ? 'Sign in' : 'Create an account'}
          </button>
        </p>
      </section>
      <p className="account-footnote">Your profile and applications are private to your account.</p>
    </main>
  )
}
