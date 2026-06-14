import { useState, useEffect } from 'react'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { formatCurrency } from '../utils/helpers'
import { PiggyBank, Target, AlertTriangle, CheckCircle, Zap, Calendar } from 'lucide-react'
import toast from 'react-hot-toast'
import { RadialBarChart, RadialBar, ResponsiveContainer, Tooltip } from 'recharts'

export default function BudgetPage() {
  const { user, updateUser } = useAuth()
  const [budget, setBudget] = useState(null)
  const [loading, setLoading] = useState(true)
  const [newBudget, setNewBudget] = useState('')
  const [saving, setSaving] = useState(false)
  const [showEdit, setShowEdit] = useState(false)

  const load = async () => {
    try {
      const res = await api.get('/budget')
      setBudget(res.data.budget)
    } catch { toast.error('Failed to load budget') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const handleSaveBudget = async (e) => {
    e.preventDefault()
    if (!newBudget || Number(newBudget) <= 0) return toast.error('Enter a valid budget amount')
    setSaving(true)
    try {
      const res = await api.post('/budget', { monthlyBudget: Number(newBudget) })
      updateUser({ monthlyBudget: res.data.monthlyBudget })
      toast.success('Budget updated! 🎯')
      setShowEdit(false)
      setNewBudget('')
      load()
    } catch { toast.error('Failed to save budget') }
    finally { setSaving(false) }
  }

  const getWarningStyle = (level) => {
    if (level === 'critical') return { color: '#fb7185', bg: 'rgba(244,63,94,0.1)', border: 'rgba(244,63,94,0.3)' }
    if (level === 'high') return { color: '#fbbf24', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.3)' }
    if (level === 'medium') return { color: '#f59e0b', bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.2)' }
    return { color: '#34d399', bg: 'rgba(16,185,129,0.1)', border: 'rgba(16,185,129,0.3)' }
  }

  const radialData = budget ? [{ name: 'Used', value: Math.min(budget.budgetUtilization, 100), fill: budget.budgetUtilization >= 90 ? '#f43f5e' : budget.budgetUtilization >= 70 ? '#f59e0b' : '#7c3aed' }] : []

  if (loading) return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 120 }} />)}
    </div>
  )

  const ws = budget ? getWarningStyle(budget.warningLevel) : {}

  return (
    <div className="page-enter" style={{ maxWidth: 900, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: 4 }}>Budget Planner 🎯</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Manage your monthly spending</p>
        </div>
        <button onClick={() => { setShowEdit(v => !v); setNewBudget(budget?.monthlyBudget || '') }} className="btn-primary">
          <Target size={15} /> {budget?.monthlyBudget ? 'Update Budget' : 'Set Budget'}
        </button>
      </div>

      {/* Budget Setup */}
      {(showEdit || !budget?.monthlyBudget) && (
        <div className="glass-card" style={{ padding: 28, marginBottom: 24, borderColor: 'rgba(124,58,237,0.3)' }}>
          <h2 style={{ fontWeight: 700, marginBottom: 16, fontSize: '1rem' }}>
            {budget?.monthlyBudget ? '✏️ Update Monthly Budget' : '🎯 Set Your Monthly Budget'}
          </h2>
          <form onSubmit={handleSaveBudget} style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 200 }}>
              <label className="input-label">Monthly Budget (₹)</label>
              <input id="budget-input" type="number" className="input-field" placeholder="e.g. 8000" value={newBudget}
                onChange={e => setNewBudget(e.target.value)} min="1" required />
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
              <button id="budget-save" type="submit" className="btn-primary" disabled={saving} style={{ padding: '10px 20px' }}>
                {saving ? '...' : 'Save Budget'}
              </button>
              {budget?.monthlyBudget && <button type="button" onClick={() => setShowEdit(false)} className="btn-secondary" style={{ padding: '10px 16px' }}>Cancel</button>}
            </div>
          </form>
          <div style={{ marginTop: 12, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            💡 Tip: Most college students in India spend ₹5,000–₹12,000/month including food, travel, and entertainment.
          </div>
        </div>
      )}

      {budget?.monthlyBudget > 0 && (
        <>
          {/* Warning Banner */}
          {budget.warningLevel !== 'low' && (
            <div style={{ padding: '14px 18px', background: ws.bg, border: `1px solid ${ws.border}`, borderRadius: 12, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
              <AlertTriangle size={18} color={ws.color} />
              <span style={{ color: ws.color, fontWeight: 600, fontSize: '0.875rem' }}>
                {budget.warningLevel === 'critical' && `🚨 Critical: You've used ${budget.budgetUtilization}% of your budget! Only ${formatCurrency(budget.remaining)} left for ${budget.daysRemaining} days.`}
                {budget.warningLevel === 'high' && `⚠️ High Usage: ${budget.budgetUtilization}% of budget used. Stay cautious!`}
                {budget.warningLevel === 'medium' && `📊 Halfway there — ${budget.budgetUtilization}% of budget used. Good pace!`}
              </span>
            </div>
          )}

          {/* Main Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20, marginBottom: 24 }}>
            {/* Radial Chart */}
            <div className="glass-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div style={{ fontWeight: 700, marginBottom: 8, fontSize: '0.95rem' }}>Budget Utilization</div>
              <div style={{ position: 'relative', width: '100%', height: 200 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <RadialBarChart cx="50%" cy="50%" innerRadius="60%" outerRadius="90%" data={radialData} startAngle={90} endAngle={-270}>
                    <RadialBar background={{ fill: 'rgba(255,255,255,0.05)' }} dataKey="value" cornerRadius={8} />
                    <Tooltip formatter={(v) => `${v}%`} contentStyle={{ background: '#141b2d', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, color: '#f1f5f9' }} />
                  </RadialBarChart>
                </ResponsiveContainer>
                <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' }}>
                  <div style={{ fontSize: '2rem', fontWeight: 900, color: radialData[0]?.fill || '#7c3aed' }}>{budget.budgetUtilization}%</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Used</div>
                </div>
              </div>
              <div style={{ textAlign: 'center', marginTop: 8 }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  {formatCurrency(budget.totalSpent)} of {formatCurrency(budget.monthlyBudget)}
                </span>
              </div>
            </div>

            {/* Stats */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                { icon: <PiggyBank size={18} color="#a78bfa" />, label: 'Monthly Budget', value: formatCurrency(budget.monthlyBudget), color: '#a78bfa' },
                { icon: <Zap size={18} color="#f43f5e" />, label: 'Total Spent', value: formatCurrency(budget.totalSpent), color: '#fb7185' },
                { icon: <CheckCircle size={18} color="#34d399" />, label: 'Remaining', value: formatCurrency(budget.remaining), color: '#34d399' },
                { icon: <Calendar size={18} color="#fbbf24" />, label: 'Daily Allowance', value: formatCurrency(budget.dailyAllowance), color: '#fbbf24' },
                { icon: <Target size={18} color="#06b6d4" />, label: 'Days Remaining', value: `${budget.daysRemaining} days`, color: '#22d3ee' },
              ].map(s => (
                <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px', background: 'rgba(255,255,255,0.04)', borderRadius: 12, border: '1px solid var(--border)' }}>
                  <div style={{ width: 38, height: 38, background: `${s.color}15`, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {s.icon}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{s.label}</div>
                    <div style={{ fontWeight: 700, color: s.color, fontSize: '1.05rem' }}>{s.value}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Progress bar */}
          <div className="glass-card" style={{ padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Budget Progress</span>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                {formatCurrency(budget.totalSpent)} / {formatCurrency(budget.monthlyBudget)}
              </span>
            </div>
            <div className="progress-bar" style={{ height: 14 }}>
              <div className={`progress-fill ${budget.budgetUtilization >= 80 ? 'progress-fill-danger' : ''}`} style={{ width: `${Math.min(budget.budgetUtilization, 100)}%` }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              <span>₹0</span>
              <span>{formatCurrency(budget.monthlyBudget / 2)}</span>
              <span>{formatCurrency(budget.monthlyBudget)}</span>
            </div>
          </div>
        </>
      )}

      {!budget?.monthlyBudget && !showEdit && (
        <div className="glass-card" style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
          <PiggyBank size={48} color="#475569" style={{ margin: '0 auto 16px' }} />
          <div style={{ fontWeight: 600, marginBottom: 8, fontSize: '1rem', color: 'var(--text-primary)' }}>No budget set yet</div>
          <div style={{ marginBottom: 20 }}>Set your monthly budget to start tracking spending</div>
          <button onClick={() => setShowEdit(true)} className="btn-primary">Set Monthly Budget</button>
        </div>
      )}
    </div>
  )
}
