import { Link } from 'react-router-dom'
import { Wallet, Brain, Heart, Mic, Camera, TrendingUp, Shield, Zap, ChevronRight, Star } from 'lucide-react'

const features = [
  { icon: '💰', title: 'Smart Expense Tracking', desc: 'Log expenses manually, by voice, or by uploading UPI screenshots. Gemini Vision extracts details automatically.' },
  { icon: '🎯', title: 'Budget Planner', desc: 'Set monthly budgets, track utilization, get daily allowances, and receive alerts before overspending.' },
  { icon: '🧘', title: 'Wellness Tracking', desc: 'Monitor sleep, stress, and mood daily. Visualize trends and understand how wellness affects your finances.' },
  { icon: '🔥', title: 'Burnout Detection', desc: 'AI-powered engine calculates your burnout risk from sleep, stress, mood, and spending anomalies.' },
  { icon: '🤖', title: 'AI Coach (Gemini)', desc: 'Chat with your AI companion for budget advice, exam stress support, food recommendations, and more.' },
  { icon: '📸', title: 'UPI Screenshot Analyzer', desc: 'Upload GPay, PhonePe, or Paytm screenshots. Gemini Vision extracts merchant, amount, and category.' },
]

const stats = [
  { value: '₹2.5L+', label: 'Tracked Monthly' },
  { value: '10K+', label: 'Students' },
  { value: '95%', label: 'Accuracy' },
  { value: '24/7', label: 'AI Available' },
]

export default function LandingPage() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-base)', color: 'var(--text-primary)' }}>
      {/* Hero */}
      <section style={{
        position: 'relative',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 24px',
        textAlign: 'center',
        overflow: 'hidden',
      }}>
        {/* Background orbs */}
        <div style={{
          position: 'absolute', top: '20%', left: '20%',
          width: 500, height: 500, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(124,58,237,0.12) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />
        <div style={{
          position: 'absolute', bottom: '20%', right: '15%',
          width: 400, height: 400, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(6,182,212,0.10) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />

        {/* Nav */}
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0,
          padding: '20px 40px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid var(--border)',
          background: 'rgba(8,12,24,0.6)',
          backdropFilter: 'blur(20px)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, background: 'linear-gradient(135deg,#7c3aed,#06b6d4)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Wallet size={18} color="white" />
            </div>
            <span style={{ fontWeight: 800, fontSize: '1.05rem' }}>PocketBuddy <span className="gradient-text">AI</span></span>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <Link to="/login" className="btn-secondary" style={{ textDecoration: 'none' }}>Login</Link>
            <Link to="/register" className="btn-primary" style={{ textDecoration: 'none' }}>Get Started</Link>
          </div>
        </div>

        {/* Hero content */}
        <div style={{ maxWidth: 720, zIndex: 1 }} className="page-enter">
          <div className="badge badge-violet" style={{ marginBottom: 24, fontSize: '0.8rem' }}>
            <Zap size={12} /> Powered by Gemini AI
          </div>
          <h1 style={{ fontSize: 'clamp(2.2rem, 5vw, 3.8rem)', fontWeight: 900, lineHeight: 1.1, marginBottom: 20 }}>
            Your Intelligent<br />
            <span className="gradient-text">Financial & Wellness</span><br />
            Companion
          </h1>
          <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: 36, maxWidth: 560, margin: '0 auto 36px' }}>
            PocketBuddy AI monitors your spending, sleep, stress, and lifestyle — then automatically provides personalized recommendations to help you thrive in college.
          </p>
          <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/register" className="btn-primary" style={{ textDecoration: 'none', padding: '13px 28px', fontSize: '1rem' }}>
              Start Free <ChevronRight size={18} />
            </Link>
            <Link to="/login" className="btn-secondary" style={{ textDecoration: 'none', padding: '13px 28px', fontSize: '1rem' }}>
              Sign In
            </Link>
          </div>
        </div>

        {/* Stats */}
        <div style={{
          position: 'absolute', bottom: 40,
          display: 'flex', gap: 40, flexWrap: 'wrap', justifyContent: 'center',
        }}>
          {stats.map(s => (
            <div key={s.label} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.6rem', fontWeight: 800 }} className="gradient-text">{s.value}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section style={{ padding: '80px 40px', maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 56 }}>
          <div className="badge badge-cyan" style={{ marginBottom: 16, display: 'inline-flex' }}>✨ Core Features</div>
          <h2 style={{ fontSize: 'clamp(1.8rem, 3vw, 2.8rem)', fontWeight: 800, marginBottom: 14 }}>
            Everything a Student Needs
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', maxWidth: 500, margin: '0 auto' }}>
            One app for finances, wellness, and AI-powered guidance — built specifically for college life.
          </p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 20,
        }}>
          {features.map((f, i) => (
            <div key={i} className="glass-card" style={{ padding: '28px' }}>
              <div style={{ fontSize: '2.2rem', marginBottom: 14 }}>{f.icon}</div>
              <h3 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 8, color: '#f1f5f9' }}>{f.title}</h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: '60px 40px', textAlign: 'center' }}>
        <div style={{
          maxWidth: 600, margin: '0 auto',
          background: 'linear-gradient(135deg, rgba(124,58,237,0.15), rgba(6,182,212,0.1))',
          border: '1px solid rgba(124,58,237,0.3)',
          borderRadius: 20,
          padding: '48px 40px',
        }}>
          <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: 14 }}>
            Ready to take control? 🚀
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 28 }}>
            Join thousands of students managing their finances and wellness smarter with AI.
          </p>
          <Link to="/register" className="btn-primary" style={{ textDecoration: 'none', padding: '14px 32px', fontSize: '1rem' }}>
            Create Free Account <ChevronRight size={18} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ padding: '24px 40px', borderTop: '1px solid var(--border)', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
        © 2024 PocketBuddy AI — Built with ❤️ for college students
      </footer>
    </div>
  )
}
