import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  LayoutDashboard, CreditCard, PiggyBank, Heart, Bot, Sparkles,
  LogOut, Menu, X, Wallet
} from 'lucide-react'

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/expenses', icon: CreditCard, label: 'Expenses' },
  { to: '/budget', icon: PiggyBank, label: 'Budget' },
  { to: '/wellness', icon: Heart, label: 'Wellness' },
  { to: '/ai-coach', icon: Bot, label: 'AI Coach' },
  { to: '/insights', icon: Sparkles, label: 'Insights' },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-base)' }}>
      {/* Sidebar — desktop */}
      <aside style={{
        width: 240,
        background: 'rgba(15,22,41,0.95)',
        backdropFilter: 'blur(20px)',
        borderRight: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        padding: '24px 16px',
        position: 'fixed',
        top: 0,
        left: 0,
        height: '100vh',
        zIndex: 50,
        transition: 'transform 0.3s ease',
      }} className="sidebar-desktop">
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 36, paddingLeft: 8 }}>
          <div style={{
            width: 38, height: 38,
            background: 'linear-gradient(135deg, #7c3aed, #06b6d4)',
            borderRadius: 10,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Wallet size={20} color="white" />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#f1f5f9' }}>PocketBuddy</div>
            <div style={{ fontSize: '0.65rem', color: 'var(--accent-violet-light)', fontWeight: 600, letterSpacing: '0.1em' }}>AI COMPANION</div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '10px 14px',
                borderRadius: 10,
                textDecoration: 'none',
                fontSize: '0.875rem',
                fontWeight: isActive ? 600 : 500,
                color: isActive ? '#f1f5f9' : 'var(--text-secondary)',
                background: isActive ? 'linear-gradient(135deg, rgba(124,58,237,0.25), rgba(6,182,212,0.1))' : 'transparent',
                border: isActive ? '1px solid rgba(124,58,237,0.3)' : '1px solid transparent',
                transition: 'all 0.2s ease',
              })}
              onMouseEnter={e => {
                if (!e.currentTarget.style.background.includes('gradient')) {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.05)'
                }
              }}
              onMouseLeave={e => {
                if (!e.currentTarget.style.background.includes('linear-gradient(135deg, rgba(124')) {
                  e.currentTarget.style.background = 'transparent'
                }
              }}
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div style={{
          marginTop: 'auto',
          padding: '14px',
          background: 'rgba(255,255,255,0.04)',
          borderRadius: 12,
          border: '1px solid var(--border)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <div style={{
              width: 34, height: 34,
              background: 'linear-gradient(135deg, #7c3aed, #06b6d4)',
              borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.875rem', fontWeight: 700, color: 'white',
              flexShrink: 0,
            }}>
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#f1f5f9', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.name}</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.email}</div>
            </div>
          </div>
          <button onClick={handleLogout} className="btn-secondary" style={{ width: '100%', justifyContent: 'center', padding: '7px 12px', fontSize: '0.8rem' }}>
            <LogOut size={14} /> Logout
          </button>
        </div>
      </aside>

      {/* Mobile header */}
      <header style={{
        display: 'none',
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        background: 'rgba(8,12,24,0.95)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--border)',
        padding: '14px 20px',
        alignItems: 'center',
        justifyContent: 'space-between',
      }} className="mobile-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 30, height: 30, background: 'linear-gradient(135deg,#7c3aed,#06b6d4)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Wallet size={16} color="white" />
          </div>
          <span style={{ fontWeight: 800, fontSize: '0.9rem' }}>PocketBuddy AI</span>
        </div>
        <button onClick={() => setMobileOpen(v => !v)} style={{ background: 'none', border: 'none', color: '#f1f5f9', cursor: 'pointer' }}>
          {mobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </header>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 99,
          background: 'rgba(0,0,0,0.7)',
          backdropFilter: 'blur(4px)',
        }} onClick={() => setMobileOpen(false)}>
          <div style={{
            position: 'absolute', top: 0, left: 0, bottom: 0, width: 260,
            background: 'rgba(15,22,41,0.98)',
            borderRight: '1px solid var(--border)',
            padding: '80px 16px 24px',
            display: 'flex', flexDirection: 'column',
          }} onClick={e => e.stopPropagation()}>
            <nav style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {navItems.map(({ to, icon: Icon, label }) => (
                <NavLink key={to} to={to} onClick={() => setMobileOpen(false)}
                  style={({ isActive }) => ({
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: '11px 14px', borderRadius: 10, textDecoration: 'none',
                    fontSize: '0.9rem', fontWeight: isActive ? 600 : 500,
                    color: isActive ? '#f1f5f9' : 'var(--text-secondary)',
                    background: isActive ? 'rgba(124,58,237,0.2)' : 'transparent',
                  })}>
                  <Icon size={18} /> {label}
                </NavLink>
              ))}
            </nav>
            <button onClick={handleLogout} className="btn-secondary" style={{ marginTop: 'auto', justifyContent: 'center' }}>
              <LogOut size={15} /> Logout
            </button>
          </div>
        </div>
      )}

      {/* Main content */}
      <main style={{
        flex: 1,
        marginLeft: 240,
        minHeight: '100vh',
        padding: '32px',
        paddingTop: '32px',
      }} className="main-content">
        <Outlet />
      </main>

      <style>{`
        @media (max-width: 768px) {
          .sidebar-desktop { display: none !important; }
          .mobile-header { display: flex !important; }
          .main-content { margin-left: 0 !important; padding: 90px 16px 24px !important; }
        }
      `}</style>
    </div>
  )
}
