import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import { formatCurrency, getCategoryIcon, getCategoryColor, formatRelativeDate, getRiskColor } from '../utils/helpers'
import { TrendingUp, TrendingDown, Wallet, Heart, Brain, Zap, RefreshCw, ChevronRight } from 'lucide-react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid } from 'recharts'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'

export default function DashboardPage() {
  const { user } = useAuth()
  const [budget, setBudget] = useState(null)
  const [breakdown, setBreakdown] = useState([])
  const [wellnessTrends, setWellnessTrends] = useState(null)
  const [insights, setInsights] = useState([])
  const [recentExpenses, setRecentExpenses] = useState([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)

  const loadDashboard = async () => {
    try {
      const [budgetRes, breakdownRes, wellnessRes, insightsRes, expensesRes] = await Promise.all([
        api.get('/budget'),
        api.get('/expenses/analytics/breakdown'),
        api.get('/wellness/trends?days=7'),
        api.get('/ai/insights?limit=1'),
        api.get('/expenses?limit=5'),
      ])
      setBudget(budgetRes.data.budget)
      setBreakdown(breakdownRes.data.breakdown)
      setWellnessTrends(wellnessRes.data)
      setInsights(insightsRes.data.insights)
      setRecentExpenses(expensesRes.data.expenses)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadDashboard() }, [])

  const handleGenerateInsights = async () => {
    setGenerating(true)
    try {
      await api.post('/ai/generate-insights')
      toast.success('AI insights updated! ✨')
      loadDashboard()
    } catch {
      toast.error('Could not generate insights')
    } finally {
      setGenerating(false)
    }
  }

  const latestInsight = insights[0]
  const pieColors = breakdown.map(b => getCategoryColor(b.category))

  if (loading) return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 120, borderRadius: 14 }} />)}
    </div>
  )

  return (
    <div className="page-enter" style={{ maxWidth: 1200, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: 4 }}>
            Hey, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            Here's your financial & wellness overview
          </p>
        </div>
        <button onClick={handleGenerateInsights} disabled={generating} className="btn-primary" style={{ padding: '10px 18px' }}>
          {generating ? <div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
            : <><RefreshCw size={15} /> Refresh AI Insights</>}
        </button>
      </div>

      {/* Stat Cards Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 24 }}>
        <div className="stat-card stat-card-violet">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Spent</span>
            <div style={{ width: 34, height: 34, background: 'rgba(124,58,237,0.2)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Wallet size={16} color="#a78bfa" />
            </div>
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, marginBottom: 4 }}>{formatCurrency(budget?.totalSpent)}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>of {formatCurrency(budget?.monthlyBudget)} budget</div>
        </div>

        <div className="stat-card stat-card-emerald">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Remaining</span>
            <div style={{ width: 34, height: 34, background: 'rgba(16,185,129,0.2)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <TrendingUp size={16} color="#34d399" />
            </div>
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#34d399', marginBottom: 4 }}>{formatCurrency(budget?.remaining)}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{budget?.daysRemaining} days left</div>
        </div>

        <div className="stat-card stat-card-amber">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Daily Allowance</span>
            <div style={{ width: 34, height: 34, background: 'rgba(245,158,11,0.2)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Zap size={16} color="#fbbf24" />
            </div>
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#fbbf24', marginBottom: 4 }}>{formatCurrency(budget?.dailyAllowance)}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>per day</div>
        </div>

        <div className="stat-card stat-card-rose">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Burnout Risk</span>
            <div style={{ width: 34, height: 34, background: 'rgba(244,63,94,0.15)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Brain size={16} color="#fb7185" />
            </div>
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: getRiskColor(latestInsight?.riskLevel), marginBottom: 4 }}>
            {latestInsight?.riskLevel || 'N/A'}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>score: {latestInsight?.burnoutScore ?? '--'}/100</div>
        </div>
      </div>

      {/* Budget Progress */}
      {budget && (
        <div className="glass-card" style={{ padding: 24, marginBottom: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>Budget Utilization</div>
            <span className={`badge ${budget.budgetUtilization >= 90 ? 'badge-rose' : budget.budgetUtilization >= 70 ? 'badge-amber' : 'badge-emerald'}`}>
              {budget.budgetUtilization}% used
            </span>
          </div>
          <div className="progress-bar">
            <div className={`progress-fill ${budget.budgetUtilization >= 80 ? 'progress-fill-danger' : ''}`}
              style={{ width: `${Math.min(budget.budgetUtilization, 100)}%` }} />
          </div>
          {budget.budgetUtilization >= 80 && (
            <div style={{ marginTop: 10, fontSize: '0.8rem', color: '#fbbf24', display: 'flex', alignItems: 'center', gap: 6 }}>
              ⚠️ {budget.budgetUtilization >= 90 ? 'Critical' : 'High'} spending — only {formatCurrency(budget.remaining)} left for {budget.daysRemaining} days
            </div>
          )}
        </div>
      )}

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20, marginBottom: 24 }}>
        {/* Expense Breakdown */}
        <div className="glass-card" style={{ padding: 24 }}>
          <div style={{ fontWeight: 700, marginBottom: 16, fontSize: '0.95rem' }}>Expense Breakdown</div>
          {breakdown.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={breakdown} dataKey="total" nameKey="category" cx="50%" cy="50%" outerRadius={80} innerRadius={40}>
                    {breakdown.map((b, i) => (
                      <Cell key={i} fill={getCategoryColor(b.category)} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatCurrency(v)} contentStyle={{ background: '#141b2d', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, color: '#f1f5f9' }} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                {breakdown.slice(0, 5).map(b => (
                  <div key={b.category} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    <div style={{ width: 10, height: 10, borderRadius: '50%', background: getCategoryColor(b.category), flexShrink: 0 }} />
                    {b.category} ({formatCurrency(b.total)})
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px 0' }}>No expenses this month</div>
          )}
        </div>

        {/* Sleep & Stress Trends */}
        <div className="glass-card" style={{ padding: 24 }}>
          <div style={{ fontWeight: 700, marginBottom: 16, fontSize: '0.95rem' }}>7-Day Wellness Trend</div>
          {wellnessTrends?.trends?.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={wellnessTrends.trends}>
                <defs>
                  <linearGradient id="sleepGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="stressGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={d => d.slice(5)} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip contentStyle={{ background: '#141b2d', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, color: '#f1f5f9', fontSize: '0.8rem' }} />
                <Area type="monotone" dataKey="sleepHours" stroke="#06b6d4" fill="url(#sleepGrad)" strokeWidth={2} name="Sleep (hrs)" />
                <Area type="monotone" dataKey="stressLevel" stroke="#f43f5e" fill="url(#stressGrad)" strokeWidth={2} name="Stress /10" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px 0' }}>
              <Heart size={32} color="#475569" style={{ margin: '0 auto 8px' }} />
              <div>Log wellness to see trends</div>
              <Link to="/wellness" className="btn-primary" style={{ textDecoration: 'none', marginTop: 12, display: 'inline-flex', padding: '8px 16px', fontSize: '0.8rem' }}>
                Log Now <ChevronRight size={14} />
              </Link>
            </div>
          )}
        </div>
      </div>

      {wellnessTrends?.trends?.some(day => day.sleepScore) && (
        <div className="glass-card" style={{ padding: 24, marginBottom: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>Health Connect Sleep Trend</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              Avg score: {wellnessTrends.averages?.avgSleepScore || '--'}/100
            </div>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={wellnessTrends.trends}>
              <defs>
                <linearGradient id="sleepScoreGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={d => d.slice(5)} />
              <YAxis tick={{ fontSize: 10, fill: '#64748b' }} domain={[0, 100]} />
              <Tooltip contentStyle={{ background: '#141b2d', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, color: '#f1f5f9', fontSize: '0.8rem' }} />
              <Area type="monotone" dataKey="sleepScore" stroke="#8b5cf6" fill="url(#sleepScoreGrad)" strokeWidth={2} name="Sleep score" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* AI Insight + Recent Expenses */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
        {/* AI Insight */}
        <div className="glass-card" style={{ padding: 24, borderColor: 'rgba(124,58,237,0.3)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <div style={{ width: 32, height: 32, background: 'linear-gradient(135deg,#7c3aed,#06b6d4)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Brain size={16} color="white" />
            </div>
            <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>Latest AI Insight</div>
          </div>
          {latestInsight ? (
            <>
              <div style={{
                padding: '12px 16px',
                background: latestInsight.riskLevel === 'High' ? 'rgba(244,63,94,0.1)' : latestInsight.riskLevel === 'Moderate' ? 'rgba(245,158,11,0.1)' : 'rgba(16,185,129,0.1)',
                border: `1px solid ${getRiskColor(latestInsight.riskLevel)}33`,
                borderRadius: 10,
                marginBottom: 12,
              }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: getRiskColor(latestInsight.riskLevel), marginBottom: 6 }}>
                  {latestInsight.riskLevel === 'High' ? '🔴' : latestInsight.riskLevel === 'Moderate' ? '🟡' : '🟢'} {latestInsight.riskLevel} Risk — Score: {latestInsight.burnoutScore}/100
                </div>
                <div style={{ fontSize: '0.85rem', color: '#f1f5f9', lineHeight: 1.6 }}>{latestInsight.recommendation}</div>
              </div>
              <Link to="/insights" style={{ textDecoration: 'none', fontSize: '0.8rem', color: '#a78bfa', display: 'flex', alignItems: 'center', gap: 4 }}>
                View all insights <ChevronRight size={14} />
              </Link>
            </>
          ) : (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '24px 0' }}>
              <div style={{ marginBottom: 10 }}>No insights yet</div>
              <button onClick={handleGenerateInsights} className="btn-primary" style={{ padding: '8px 16px', fontSize: '0.8rem' }}>
                Generate Now
              </button>
            </div>
          )}
        </div>

        {/* Recent Expenses */}
        <div className="glass-card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>Recent Expenses</div>
            <Link to="/expenses" style={{ textDecoration: 'none', fontSize: '0.8rem', color: '#a78bfa', display: 'flex', alignItems: 'center', gap: 4 }}>
              View all <ChevronRight size={14} />
            </Link>
          </div>
          {recentExpenses.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {recentExpenses.map(e => (
                <div key={e._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'rgba(255,255,255,0.04)', borderRadius: 10, border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 34, height: 34, background: `${getCategoryColor(e.category)}20`, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem' }}>
                      {getCategoryIcon(e.category)}
                    </div>
                    <div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{e.merchant || e.description || e.category}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{formatRelativeDate(e.date)}</div>
                    </div>
                  </div>
                  <div style={{ fontWeight: 700, color: '#f43f5e', fontSize: '0.9rem' }}>-{formatCurrency(e.amount)}</div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '24px 0' }}>
              No expenses yet
              <br />
              <Link to="/expenses" className="btn-primary" style={{ textDecoration: 'none', marginTop: 12, display: 'inline-flex', padding: '8px 16px', fontSize: '0.8rem' }}>
                Add Expense
              </Link>
            </div>
          )}
        </div>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
