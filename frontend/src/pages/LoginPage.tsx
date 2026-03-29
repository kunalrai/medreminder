import { useState, useRef } from 'react'
import type { FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion, useMotionValue, useSpring } from 'framer-motion'
import { useAuth } from '../AuthContext'

// Floating animated blob
function Blob({
  color,
  size,
  initialX,
  initialY,
  duration,
  delay,
}: {
  color: string
  size: number
  initialX: string
  initialY: string
  duration: number
  delay: number
}) {
  return (
    <motion.div
      className="absolute rounded-full opacity-20 blur-3xl pointer-events-none"
      style={{
        background: color,
        width: size,
        height: size,
        left: initialX,
        top: initialY,
      }}
      animate={{
        x: [0, 40, -30, 20, 0],
        y: [0, -30, 40, -20, 0],
        scale: [1, 1.15, 0.9, 1.05, 1],
        opacity: [0.18, 0.28, 0.15, 0.25, 0.18],
      }}
      transition={{
        duration,
        delay,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
    />
  )
}

// Letter-by-letter title reveal
function AnimatedTitle({ text }: { text: string }) {
  return (
    <span className="inline-flex">
      {text.split('').map((char, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.4 + i * 0.045, ease: 'easeOut' }}
        >
          {char === ' ' ? '\u00A0' : char}
        </motion.span>
      ))}
    </span>
  )
}

// 3D floating medical icon
function FloatingIcon({
  icon,
  style,
  duration,
  rotateZRange,
}: {
  icon: string
  style: React.CSSProperties
  duration: number
  rotateZRange: [number, number]
}) {
  return (
    <motion.div
      className="absolute text-2xl pointer-events-none select-none"
      style={{ ...style, transformStyle: 'preserve-3d' }}
      animate={{
        y: [0, -18, -8, -20, 0],
        rotateY: [0, 180, 360],
        rotateZ: [rotateZRange[0], rotateZRange[1], rotateZRange[0]],
      }}
      transition={{
        duration,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
    >
      {icon}
    </motion.div>
  )
}

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [focusedField, setFocusedField] = useState<string | null>(null)

  // Interactive tilt motion values
  const cardRef = useRef<HTMLDivElement>(null)
  const mouseX = useMotionValue(0)
  const mouseY = useMotionValue(0)
  const rotateX = useSpring(useMotionValue(0), { stiffness: 150, damping: 20 })
  const rotateY = useSpring(useMotionValue(0), { stiffness: 150, damping: 20 })

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    const dx = (e.clientX - cx) / (rect.width / 2)
    const dy = (e.clientY - cy) / (rect.height / 2)
    mouseX.set(dx)
    mouseY.set(dy)
    rotateX.set(-dy * 8)
    rotateY.set(dx * 8)
  }

  const handleMouseLeave = () => {
    mouseX.set(0)
    mouseY.set(0)
    rotateX.set(0)
    rotateY.set(0)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email, password)
      navigate('/dashboard')
    } catch (err: unknown) {
      const errorMessage =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
          : 'Login failed'
      setError(errorMessage || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-slate-100 p-4 relative overflow-hidden">
      {/* Floating background blobs */}
      <Blob color="#3b82f6" size={400} initialX="10%" initialY="5%" duration={12} delay={0} />
      <Blob color="#06b6d4" size={300} initialX="65%" initialY="10%" duration={15} delay={2} />
      <Blob color="#818cf8" size={350} initialX="50%" initialY="55%" duration={18} delay={1} />
      <Blob color="#34d399" size={250} initialX="5%" initialY="60%" duration={14} delay={3} />
      <Blob color="#f472b6" size={200} initialX="75%" initialY="70%" duration={16} delay={0.5} />

      {/* 3D floating medical icons */}
      <FloatingIcon icon="🏥" style={{ left: '8%', top: '15%', zIndex: 5 }} duration={8} rotateZRange={[-5, 5]} />
      <FloatingIcon icon="💊" style={{ right: '10%', top: '20%', zIndex: 5 }} duration={10} rotateZRange={[-8, 8]} />
      <FloatingIcon icon="🩺" style={{ left: '12%', bottom: '25%', zIndex: 5 }} duration={12} rotateZRange={[-4, 4]} />
      <FloatingIcon icon="❤️" style={{ right: '8%', bottom: '30%', zIndex: 5 }} duration={7} rotateZRange={[-6, 6]} />
      <FloatingIcon icon="🧬" style={{ left: '50%', top: '8%', zIndex: 5 }} duration={9} rotateZRange={[-3, 3]} />

      {/* perspective-1000 wrapper for interactive tilt */}
      <div
        className="w-full max-w-md relative z-10"
        style={{ perspective: 1000 }}
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        {/* 3D rotating card on load + interactive tilt */}
        <motion.div
          className="bg-white/80 backdrop-blur-md rounded-2xl shadow-xl p-8 border border-white/60"
          initial={{ rotateY: -15, rotateX: 10, scale: 0.85, opacity: 0 }}
          animate={{ rotateY: 0, rotateX: 0, scale: 1, opacity: 1 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          style={{
            transformStyle: 'preserve-3d',
            rotateX,
            rotateY,
          }}
        >
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-slate-800">
              <AnimatedTitle text="MedReminder" />
            </h1>
            <motion.p
              className="text-slate-500 mt-2"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.9, duration: 0.4 }}
            >
              Sign in to your account
            </motion.p>
          </div>

          {error && (
            <motion.div
              className="bg-red-50 text-red-600 px-4 py-3 rounded-lg text-sm mb-6"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
            >
              {error}
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <motion.div
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5, duration: 0.35 }}
            >
              <label className="block text-sm font-medium text-slate-700 mb-2">Email</label>
              <motion.input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
                required
                animate={{
                  boxShadow:
                    focusedField === 'email'
                      ? '0 0 0 3px rgba(59,130,246,0.25)'
                      : '0 0 0 0px rgba(59,130,246,0)',
                }}
                transition={{ duration: 0.2 }}
                className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-colors"
                placeholder="doctor@example.com"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.6, duration: 0.35 }}
            >
              <label className="block text-sm font-medium text-slate-700 mb-2">Password</label>
              <motion.input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
                required
                animate={{
                  boxShadow:
                    focusedField === 'password'
                      ? '0 0 0 3px rgba(59,130,246,0.25)'
                      : '0 0 0 0px rgba(59,130,246,0)',
                }}
                transition={{ duration: 0.2 }}
                className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-colors"
                placeholder="••••••••"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7, duration: 0.35 }}
            >
              <motion.button
                type="submit"
                disabled={loading}
                className="w-full relative overflow-hidden bg-blue-600 text-white font-medium py-3 px-4 rounded-lg disabled:opacity-50"
                whileHover={!loading ? { scale: 1.02 } : {}}
                whileTap={!loading ? { scale: 0.98 } : {}}
                transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              >
                {/* Shimmer effect on hover */}
                <motion.span
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-full"
                  whileHover={{ translateX: '200%' }}
                  transition={{ duration: 0.6, ease: 'easeInOut' }}
                />
                <span className="relative z-10">{loading ? 'Signing in...' : 'Sign In'}</span>
              </motion.button>
            </motion.div>
          </form>

          <motion.p
            className="mt-6 text-center text-slate-500 text-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.85 }}
          >
            No account?{' '}
            <Link to="/register" className="text-blue-600 hover:text-blue-700 font-medium">
              Register
            </Link>
          </motion.p>
        </motion.div>
      </div>
    </div>
  )
}
