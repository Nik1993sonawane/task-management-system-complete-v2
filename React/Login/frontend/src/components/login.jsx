import { useState } from 'react'
import dashboardIllustration from '../assets/task-dashboard-3d.png'
import { ArrowRight, BarChart3, Check, CircleUserRound, ClipboardCheck, Eye, EyeOff, FolderKanban, KeyRound, LockKeyhole, Mail, UserPlus, UsersRound, X, Zap } from 'lucide-react'


function BrandMark({ className = '' }) {
  return <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true"><path d="M49 8H17a9 9 0 0 0-9 9v30a9 9 0 0 0 9 9h29a9 9 0 0 0 9-9V30" stroke="var(--color-magenta)" strokeWidth="8" strokeLinecap="round" /><path d="M29 8H17a9 9 0 0 0-9 9v30a9 9 0 0 0 9 9" stroke="var(--color-mint)" strokeWidth="8" strokeLinecap="round" /><path d="m20 29 12 12L59 12" stroke="var(--color-mint)" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" /></svg>
}

function DashboardArt() {
  return <img className="dashboard-art" src={dashboardIllustration} alt="3D task dashboard laptop with calendar, clock, growth chart, plant and target" decoding="async" />
}

export default function Login({ onAuthenticated }) {
  const [role, setRole] = useState('Admin')
  const [showPassword, setShowPassword] = useState(false)
  const [notice, setNotice] = useState('')
  const [alert, setAlert] = useState(null)
  const [registerOpen, setRegisterOpen] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSubmitting) return
    const fields = new FormData(event.currentTarget)
    if (!String(fields.get('identifier') || '').trim() || !String(fields.get('password') || '')) {
      setAlert({ kind: 'error', title: 'Missing login details', message: 'Enter your username/email and password to continue.' })
      return
    }
    if (!fields.get('remember')) {
      setAlert({ kind: 'error', title: 'Confirm your sign-in', message: 'Select the Remember Me checkbox before continuing.' })
      return
    }
    setIsSubmitting(true)
    setNotice('')
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || '/api'}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          identifier: fields.get('identifier').trim(),
          password: fields.get('password'),
          role: role.toLowerCase(),
        }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(Object.values(data.errors || {}).flat()[0] || data.message || 'Login failed. Please try again.')
      }
      if (!data.token || data.user?.role !== role.toLowerCase()) {
        throw new Error(`Please use a valid ${role} account.`)
      }
      localStorage.removeItem('auth_token')
      localStorage.removeItem('auth_user')
      sessionStorage.removeItem('auth_token')
      sessionStorage.removeItem('auth_user')
      const storage = fields.get('remember') ? localStorage : sessionStorage
      storage.setItem('auth_token', data.token)
      storage.setItem('auth_user', JSON.stringify(data.user))
      setAlert({ kind: 'success', title: 'Login successful', message: `Welcome, ${data.user.name}.`, user: data.user })
    } catch (error) {
      setAlert({ kind: 'error', title: 'Login failed', message: error instanceof TypeError || error instanceof SyntaxError
        ? 'Unable to connect to the login server. Please check that the API is running.'
        : error.message })
    } finally {
      setIsSubmitting(false)
    }
  }

  async function requestRegistration(event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || '/api'}/registration-requests`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ name: values.get('name'), email: values.get('email') }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Could not submit registration request.')
      setRegisterOpen(false)
      setAlert({ kind: 'success', title: 'Request sent', message: 'The administrator has been notified. They will create your login credentials.' })
    } catch (error) {
      setAlert({ kind: 'error', title: 'Request not sent', message: error instanceof TypeError ? 'Unable to connect to the server.' : error.message })
    }
  }

  async function requestPasswordReset(event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || '/api'}/password-reset-requests`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email: values.get('email') }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Could not submit password reset request.')
      setResetOpen(false)
      setAlert({ kind: 'success', title: 'Request sent', message: 'The administrator has been notified. If the account exists, a new password will be generated and shown in the server terminal.' })
    } catch (error) {
      setAlert({ kind: 'error', title: 'Request not sent', message: error instanceof TypeError ? 'Unable to connect to the server.' : error.message })
    }
  }

  return <main className="login-page min-h-screen flex items-center justify-center p-3 sm:p-6">
    <div className="login-shell relative grid w-full max-w-[1320px] overflow-hidden rounded-[28px] border border-white/20 lg:grid-cols-[1.65fr_1fr]">
      <svg className="background-waves" viewBox="0 0 1320 620" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="wave-fill" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#16354d" stopOpacity=".7" />
            <stop offset="1" stopColor="#155361" stopOpacity=".2" />
          </linearGradient>
          <linearGradient id="wave-teal" x1="0" y1="0" x2="1" y2="0">
            <stop stopColor="#20bfb4" stopOpacity="0" />
            <stop offset=".45" stopColor="#38d4c4" stopOpacity=".85" />
            <stop offset="1" stopColor="#36c7c4" stopOpacity=".55" />
          </linearGradient>
          <linearGradient id="wave-top" x1="0" y1="1" x2="1" y2="0">
            <stop stopColor="#2d9daa" stopOpacity="0" />
            <stop offset=".48" stopColor="#4eabb9" stopOpacity=".7" />
            <stop offset="1" stopColor="#df4a9b" stopOpacity=".5" />
          </linearGradient>
        </defs>
        <path d="M270 620C405 516 458 545 588 593S828 664 1035 573 1220 472 1320 476V620Z" fill="url(#wave-fill)" />
        <path d="M627 620C801 487 914 503 1037 515S1227 547 1320 444V620Z" fill="#28b8b0" opacity=".12" />
        <path d="M628 620C806 484 904 504 1042 516S1222 546 1320 444" stroke="url(#wave-teal)" strokeWidth="2" fill="none" />
        <path d="M813 595C985 561 1036 658 1202 599S1288 554 1320 519" stroke="#339ca6" strokeOpacity=".4" strokeWidth="1.5" fill="none" />
        <path d="M505 157C600 184 646 116 695 88S785 57 834 91" stroke="url(#wave-top)" strokeWidth="2.5" fill="none" />
      </svg>
      <section className="hero-panel relative min-w-0 overflow-hidden px-7 pt-8 pb-6 sm:px-12 sm:pt-11" aria-label="Task Manager introduction">
        <a href="./" className="relative z-10 inline-flex items-center gap-3 no-underline"><BrandMark className="h-14 w-14" /><div><div className="text-[28px] font-bold leading-tight text-white">Task<span className="text-magenta">Manager</span></div><p className="mt-0.5 text-sm tracking-wide text-white/70">Plan • Assign • Track • Complete</p></div></a>
        <h1 className="relative z-10 mt-12 text-[clamp(2.4rem,4.2vw,3.7rem)] font-bold leading-[1.04] tracking-tight text-white">Task Management<br />System</h1>
        <p className="relative z-10 mt-5 max-w-80 text-lg leading-snug text-mint">Organize your tasks, manage your team<br className="hidden sm:block" /> and boost productivity.</p>
        <div className="mt-4 h-0.5 w-24 bg-gradient-to-r from-rose to-transparent" />
        <section className="role-feature-list" aria-label="Admin and user features">
          <article className="role-feature-card"><span className="role-feature-icon admin"><FolderKanban size={17} /></span><div><h3>Admin controls</h3><p>Create projects, assign tasks, monitor progress and close overdue work.</p></div></article>
          <article className="role-feature-card"><span className="role-feature-icon user"><UsersRound size={17} /></span><div><h3>User workspace</h3><p>View assigned tasks and update their status as work progresses.</p></div></article>
          <article className="role-feature-card"><span className="role-feature-icon task"><ClipboardCheck size={17} /></span><div><h3>Complete task details</h3><p>Title, description, status, priority, due date and assigned user.</p></div></article>
        </section>
        <DashboardArt />
        <p className="hero-tagline relative z-10 mt-9 w-fit -rotate-6 text-[29px] italic leading-tight text-white">Make Smarter,<br /><span className="ml-10 text-mint">Achieve More...</span></p>
      </section>

      <section className="login-card relative z-10 bg-white shadow-2xl" aria-label="Sign in">
        <div className="flex rounded-xl border border-line bg-slate-50 p-1" role="tablist" aria-label="Account type">{[['Admin', KeyRound], ['User', CircleUserRound]].map(([name, Icon]) => <button key={name} type="button" role="tab" id={`${name.toLowerCase()}-tab`} aria-selected={role === name} aria-controls="login-panel" disabled={isSubmitting} onKeyDown={(event) => {
          if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
            event.preventDefault()
            const nextRole = event.key === 'Home' ? 'Admin' : event.key === 'End' ? 'User' : role === 'Admin' ? 'User' : 'Admin'
            setRole(nextRole)
            setShowPassword(false)
            setNotice('')
            document.getElementById(`${nextRole.toLowerCase()}-tab`)?.focus()
          }
        }} tabIndex={role === name ? 0 : -1} onClick={() => { setRole(name); setShowPassword(false); setNotice('') }} className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition ${role === name ? 'bg-mint text-ink shadow-md' : 'text-muted hover:bg-slate-100'}`}><Icon size={21} />{name}</button>)}</div>
        <div className="mt-8 text-center"><BrandMark className="mx-auto h-16 w-16" /><h2 className="mt-4 text-[28px] font-bold tracking-tight text-ink">Welcome, {role}</h2><p className="mt-0.5 text-sm text-muted">Sign in to access your {role} dashboard</p></div>
        <form key={role} id="login-panel" role="tabpanel" aria-labelledby={`${role.toLowerCase()}-tab`} aria-label={`${role} login form`} className="mt-6" noValidate onSubmit={handleSubmit}>
          <label className="input-wrap flex items-center gap-4 rounded-xl border border-line px-4"><Mail size={21} className="shrink-0 text-muted" /><span className="sr-only">{role} Username or Email</span><input name="identifier" type="text" autoComplete="username" required placeholder="Username or Email Address" className="min-w-0 flex-1 bg-transparent py-3 text-sm text-ink outline-none placeholder:text-muted" /></label>
          <label className="input-wrap mt-3 flex items-center gap-4 rounded-xl border border-line px-4"><LockKeyhole size={21} className="shrink-0 text-muted" /><span className="sr-only">Password</span><input name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required placeholder="Password" className="min-w-0 flex-1 bg-transparent py-3 text-sm text-ink outline-none placeholder:text-muted" /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)} className="text-muted">{showPassword ? <Eye size={20} /> : <EyeOff size={20} />}</button></label>
          <div className="my-4 flex items-center justify-between gap-3 text-xs"><label className="flex cursor-pointer items-center gap-2 text-ink"><input name="remember" type="checkbox" className="h-4 w-4 accent-teal" />Remember Me</label>{role !== 'Admin' && <button type="button" className="text-magenta hover:underline" onClick={() => setResetOpen(true)}>Forgot Password?</button>}</div>
          <button type="submit" aria-label={`${role} Login`} disabled={isSubmitting} className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-magenta to-rose py-2.5 font-semibold text-white shadow-[0_5px_12px_var(--login-button-shadow)] transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60">{isSubmitting ? 'Signing in...' : 'Login'} <ArrowRight size={20} /></button>
        </form>
        <div className="my-4 flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-line" />OR<span className="h-px flex-1 bg-line" /></div>
        <button type="button" onClick={() => setNotice('Connect your Google sign-in provider to continue with Google.')} className="flex w-full items-center justify-center gap-3 rounded-full border border-teal py-2 text-sm font-semibold text-ink shadow-[0_3px_7px_var(--login-mint-shadow)] transition hover:bg-mint/10"><svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true"><path fill="#4285f4" d="M22 12.2c0-.7-.1-1.4-.2-2.2H12v4h5.6a4.8 4.8 0 0 1-2.1 3.1v2.6h3.4c2-1.8 3.1-4.4 3.1-7.5Z" /><path fill="#34a853" d="M12 22c2.8 0 5.1-.9 6.9-2.5l-3.4-2.6c-.9.6-2.1 1-3.5 1-2.7 0-5-1.8-5.8-4.3H2.7v2.7A10.4 10.4 0 0 0 12 22Z" /><path fill="#fbbc05" d="M6.2 13.6a6 6 0 0 1 0-3.2V7.7H2.7a10 10 0 0 0 0 8.6Z" /><path fill="#ea4335" d="M12 6.1c1.5 0 2.9.5 4 1.6l3-3A10 10 0 0 0 2.7 7.7l3.5 2.7C7 7.9 9.3 6.1 12 6.1Z" /></svg>Continue with Google</button>
        {role !== 'Admin' && <p className="mt-5 text-center text-xs text-ink">Don’t have an account? <button type="button" className="ml-1 font-semibold text-teal hover:underline" onClick={() => setRegisterOpen(true)}>Register Here</button></p>}
        {notice && <p role="status" className="mt-4 rounded-lg bg-mint/10 p-3 text-center text-xs leading-relaxed text-ink">{notice}</p>}
      </section>
    </div>
    {alert && <div className="login-alert-backdrop login-sweetalert-backdrop" role="presentation"><section className="login-alert-card" role="alertdialog" aria-modal="true" aria-labelledby="login-alert-title"><span className={`login-alert-mark ${alert.kind}`}>{alert.kind === 'success' ? '✓' : '!'}</span><h2 id="login-alert-title">{alert.title}</h2><p>{alert.message}</p><button className={alert.kind} onClick={() => { const signedIn = alert.user; setAlert(null); if (signedIn) onAuthenticated?.(signedIn) }}>Continue</button></section></div>}
    {registerOpen && <div className="login-alert-backdrop" onClick={() => setRegisterOpen(false)}><section className="auth-request-modal" role="dialog" aria-modal="true" aria-labelledby="register-title" onClick={event => event.stopPropagation()}><div className="auth-request-header"><h2 id="register-title"><span className="auth-request-icon"><UserPlus size={18} /></span>Request an account</h2><button type="button" className="auth-request-close" aria-label="Close dialog" onClick={() => setRegisterOpen(false)}><X size={19} /></button></div><form className="auth-request-form" onSubmit={requestRegistration}><div className="auth-request-fields"><p>Send your details to the administrator for approval.</p><label>Your name<input name="name" required maxLength="255" placeholder="Enter your full name" /></label><label>Email address<input name="email" type="email" autoComplete="email" required placeholder="name@example.com" /></label></div><div className="auth-request-actions"><button type="button" className="auth-request-cancel" onClick={() => setRegisterOpen(false)}>Cancel</button><button type="submit" className="auth-request-submit"><Check size={15} />Send request</button></div></form></section></div>}
    {resetOpen && <div className="login-alert-backdrop" onClick={() => setResetOpen(false)}><section className="auth-request-modal" role="dialog" aria-modal="true" aria-labelledby="reset-title" onClick={event => event.stopPropagation()}><div className="auth-request-header"><h2 id="reset-title"><span className="auth-request-icon"><ClipboardCheck size={18} /></span>Reset password</h2><button type="button" className="auth-request-close" aria-label="Close dialog" onClick={() => setResetOpen(false)}><X size={19} /></button></div><form className="auth-request-form" onSubmit={requestPasswordReset}><div className="auth-request-fields"><p>Send a password reset request to the administrator.</p><label>Email address<input name="email" type="email" autoComplete="email" required placeholder="name@example.com" /></label></div><div className="auth-request-actions"><button type="button" className="auth-request-cancel" onClick={() => setResetOpen(false)}>Cancel</button><button type="submit" className="auth-request-submit"><Check size={15} />Submit request</button></div></form></section></div>}
  </main>
}

