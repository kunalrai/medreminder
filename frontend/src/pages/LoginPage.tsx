import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../AuthContext'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email, password)
      navigate('/dashboard')
    } catch (err: any) {
      setError(err.response?.data?.error || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
      <div style={{ background: 'white', padding: 40, borderRadius: 12, boxShadow: '0 2px 16px rgba(0,0,0,0.08)', width: 360 }}>
        <h1 style={{ marginBottom: 8, fontSize: 24 }}>MedReminder</h1>
        <p style={{ color: '#64748b', marginBottom: 24 }}>Sign in to your account</p>
        {error && <div style={{ background: '#fee2e2', color: '#dc2626', padding: '10px 12px', borderRadius: 6, marginBottom: 16, fontSize: 14 }}>{error}</div>}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required
            style={{ padding: '10px 12px', borderRadius: 6, border: '1px solid #e2e8f0', fontSize: 14 }} />
          <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required
            style={{ padding: '10px 12px', borderRadius: 6, border: '1px solid #e2e8f0', fontSize: 14 }} />
          <button type="submit" disabled={loading}
            style={{ background: '#1e40af', color: 'white', border: 'none', padding: '10px 12px', borderRadius: 6, fontSize: 14, cursor: 'pointer' }}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        <p style={{ marginTop: 16, fontSize: 14, color: '#64748b', textAlign: 'center' }}>
          No account? <Link to="/register" style={{ color: '#1e40af' }}>Register</Link>
        </p>
      </div>
    </div>
  )
}
