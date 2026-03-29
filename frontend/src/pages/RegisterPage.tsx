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
        x: [0, -40, 30, -20, 0],
        y: [0, 30, -40, 20, 0],
        scale: [1, 1.1, 0.92, 1.06, 1],
        opacity: [0.18, 0.26, 0.14, 0.22, 0.18],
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
    <span className="inline-flex flex-wrap justify-center">
      {text.split('').map((char, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.3 + i * 0.04, ease: 'easeOut' }}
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

const formFields = [
  { key: 'name', label: 'Full Name *', type: 'text', placeholder: 'Dr. John Doe', required: true },
  { key: 'email', label: 'Email *', type: 'email', placeholder: 'doctor@example.com', required: true },
  { key: 'password', label: 'Password *', type: 'password', placeholder: '••••••••', required: true },
  { key: 'phone', label: 'Phone', type: 'tel', placeholder: '+1 234 567 8900', required: false },
  { key: 'specialty', label: 'Specialty', type: 'text', placeholder: 'General Practice', required: false },
]

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '', name: '', phone: '', specialty: '' })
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
      await register(form)
      navigate('/dashboard')
    } catch (err: unknown) {
      const errorMessage =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
          : 'Registration failed'
      setError(errorMessage || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  const updateField = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [field]: e.target.value }))
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-slate-100 p-4 relative overflow-hidden">
      {/* Floating background blobs */}
      <Blob color="#6366f1" size={380} initialX="5%" initialY="0%" duration={14} delay={0} />
      <Blob color="#3b82f6" size={280} initialX="70%" initialY="5%" duration={17} delay={1.5} />
      <Blob color="#06b6d4" size={320} initialX="55%" initialY="50%" duration={12} delay={0.5} />
      <Blob color="#10b981" size={240} initialX="0%" initialY="65%" duration={16} delay={2} />
      <Blob color="#f59e0b" size={200} initialX="80%" initialY="72%" duration={13} delay={1} />

      {/* 3D floating medical icons */}
      <FloatingIcon icon="🏥" style={{ left: '7%', top: '12%', zIndex: 5 }} duration={8} rotateZRange={[-5, 5]} />
      <FloatingIcon icon="💉" style={{ right: '9%', top: '18%', zIndex: 5 }} duration={10} rotateZRange={[-7, 7]} />
      <FloatingIcon icon="📋" style={{ left: '10%', bottom: '20%', zIndex: 5 }} duration={12} rotateZRange={[-4, 4]} />
      <FloatingIcon icon="🩻" style={{ right: '7%', bottom: '25%', zIndex: 5 }} duration={9} rotateZRange={[-6, 6]} />
      <FloatingIcon icon="⚕️" style={{ left: '48%', top: '6%', zIndex: 5 }} duration={11} rotateZRange={[-3, 3]} />

      {/* perspective-1000 wrapper for interactive tilt */}
      <div
        className="w-full max-w-md relative z-10 py-6"
        style={{ perspective: 1000 }}
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        {/* 3D rotating card entrance + interactive tilt */}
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
              <AnimatedTitle text="Create Account" />
            </h1>
            <motion.p
              className="text-slate-500 mt-2"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.85, duration: 0.4 }}
            >
              Join MedReminder as a doctor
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

          <form onSubmit={handleSubmit} className="space-y-4">
            {formFields.map(({ key, label, type, placeholder, required }, i) => (
              <motion.div
                key={key}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 + i * 0.08, duration: 0.35 }}
              >
                <label className="block text-sm font-medium text-slate-700 mb-2">{label}</label>
                <motion.input
                  type={type}
                  value={form[key as keyof typeof form]}
                  onChange={updateField(key)}
                  onFocus={() => setFocusedField(key)}
                  onBlur={() => setFocusedField(null)}
                  required={required}
                  placeholder={placeholder}
                  animate={{
                    boxShadow:
                      focusedField === key
                        ? '0 0 0 3px rgba(59,130,246,0.25)'
                        : '0 0 0 0px rgba(59,130,246,0)',
                  }}
                  transition={{ duration: 0.2 }}
                  className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-colors"
                />
              </motion.div>
            ))}

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.85, duration: 0.35 }}
            >
              <motion.button
                type="submit"
                disabled={loading}
                className="w-full relative overflow-hidden bg-blue-600 text-white font-medium py-3 px-4 rounded-lg disabled:opacity-50 mt-2"
                whileHover={!loading ? { scale: 1.02 } : {}}
                whileTap={!loading ? { scale: 0.98 } : {}}
                transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              >
                {/* Shimmer on hover */}
                <motion.span
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-full"
                  whileHover={{ translateX: '200%' }}
                  transition={{ duration: 0.6, ease: 'easeInOut' }}
                />
                <span className="relative z-10">{loading ? 'Creating...' : 'Create Account'}</span>
              </motion.button>
            </motion.div>
          </form>

          <motion.p
            className="mt-6 text-center text-slate-500 text-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1 }}
          >
            Already have an account?{' '}
            <Link to="/login" className="text-blue-600 hover:text-blue-700 font-medium">
              Sign in
            </Link>
          </motion.p>
        </motion.div>
      </div>
    </div>
  )
}
