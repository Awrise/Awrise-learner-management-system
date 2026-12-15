import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, Field, Input, useToast, Chip } from '../components/ui.jsx'
import { useStore } from '../store.jsx'

export default function SignIn() {
  const { signIn } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const [email, setEmail] = useState('')
  const go = () => { signIn('administrator'); nav('/admin') }

  return (
    <div className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-line bg-white p-8 shadow-sm">
        <img src={`${import.meta.env.BASE_URL}logo.jpg`} alt="AWRISE: let's build the future together" className="mx-auto h-28 w-28 rounded-full object-cover" />
        <h1 className="mt-4 text-center text-2xl font-extrabold">Sign in to AWRISE</h1>
        <p className="mt-1 text-center text-sm text-mute">One door for everyone. The system opens the portal that matches your role.</p>
        <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); go() }}>
          <Field label="Email">{(id) => <Input id={id} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@awrise.org.za" autoComplete="username" />}</Field>
          <Field label="Password">{(id) => <Input id={id} type="password" placeholder="••••••••" autoComplete="current-password" />}</Field>
          <Button variant="primary" className="w-full !py-3" type="submit">Sign in</Button>
          <button type="button" className="block w-full text-center text-sm font-semibold text-globe hover:underline" onClick={() => toast(email ? `A reset link would be emailed to ${email} (not connected in the prototype).` : 'Enter your email first, then choose reset.', 'info')}>
            Forgot your password?
          </button>
        </form>
        <div className="mt-6 rounded-2xl bg-sand p-4">
          <div className="mb-2 flex items-center justify-between text-xs font-bold tracking-wide text-mute">
            MEETING SHORTCUT <Chip tone="ochre">Demo only</Chip>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Button size="sm" disabled title="Built in a later step">Learner</Button>
            <Button size="sm" disabled title="Built in a later step">Mentor</Button>
            <Button size="sm" variant="navy" onClick={go}>Admin</Button>
          </div>
          <p className="mt-2 text-xs text-mute">Only the administrator portal is built so far. This shortcut is removed in the real system.</p>
        </div>
      </div>
    </div>
  )
}
