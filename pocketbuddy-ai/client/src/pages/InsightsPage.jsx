import { useState, useEffect } from 'react'
import api from '../services/api'
import { formatCurrency, getRiskColor, formatRelativeDate } from '../utils/helpers'
import { Brain, RefreshCw, TrendingUp, Heart, Wallet, Zap, CheckCircle, AlertTriangle, XCircle, Info } from 'lucide-react'
import toast from 'react-hot-toast'

const severityConfig = {
  info:    { icon: <Info size={16} />,         color: '#22d3ee',  bg: 'rgba(6,182,212,0.1)',   border: 'rgba(6,182,212,0.25)' },
  success: { icon: <CheckCircle size={16} />,   color: '#34d399',  bg: 'rgba(16,185,129,0.1)',  border: 'rgba(16,185,129,0.25)' },
  warning: { icon: <AlertTriangle size={16} />, color: '#fbbf24',  bg: 'rgba(245,158,11,0.1)',  border: 'rgba(245,158,11,0.25)' },
  danger:  { icon: <XCircle size={16} />,       color: '#fb7185',  bg: 'rgba(244,63,94,0.1)',   border: 'rgba(244,63,94,0.25)' },
}

const typeIcon = {
  financial: <Wallet size={15} />,
  wellness:  <Heart size={15} />,
  burnout:   <Brain size={15} />,
  general:   <Zap size={15} />,
}

const BurnoutGauge = ({ score, risk }) => {
  const color = getRiskColor(risk)
  const pct = Math.min(score, 100)
  const r = 70
  const circumference = 2 * Math.PI * r
  const dashOffset = circumference - (pct / 100) * circumference

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <svg width={180} height={180} style={{ overflow: 'visible' }}>
        <circle cx={90} cy={90} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={14} />
        <circle
          cx={90} cy={90} r={r}
          fill="none"
          stroke={color}
          strokeWidth={14}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          transform="rotate(-90 90 90)"
          style={{ transition: 'stroke-dashoffset 1.5s ease', filter: `drop-shadow(0 0 8px ${color}80)` }}
        />
        <text x={90} y={85} textAnchor="middle" fill="#f1f5f9" fontSize={28} fontWeight={800} fontFamily="Inter">{score}</text>
        <text x={90} y={108} textAnchor="middle" fill="#94a3b8" fontSize={12} fontFamily="Inter">/100</text>
      </svg>
      <div style={{
        padding: '6px 18px',
        borderRadius: 999,
        background: `${color}20`,
        border: `1px solid ${color}50`,
        color, fontWeight: 700, fontSize: '0.9rem',
      }}>
        {risk === 'High' ? '🔴' : risk === 'Moderate' ? '🟡' : '🟢'} {risk} Risk
      </div>
    </div>
  )
}

export default function InsightsPage() {
  const [insights, setInsights] = useState([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const res = await api.get('/ai/insights?limit=5')
      setInsights(res.data.insights)
    } catch { toast.error('Failed to load insights') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const handleGenerate = async () => {
    setGenerating(true)
    try {
      await api.post('/ai/generate-insights')
      toast.success('Fresh insights generated! ✨')
      load()
    } catch { toast.error('Could not generate insights — check Gemini API key') }
    finally { setGenerating(false) }
  }

  const latest = insights[0]

  return (
    <div className="page-enter" style={{ maxWidth: 1100, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: 4 }}>AI Insights ✨</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Personalized burnout analysis & recommendations</p>
        </div>
        <button onClick={handleGenerate} disabled={generating} className="btn-primary">
          {generating
            ? <><div style={{ width: 15, height: 15, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} /> Analyzing...</>
            : <><RefreshCw size={15} /> Generate Insights</>}
        </button>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 140 }} />)}
        </div>
      ) : !latest ? (
        <div className="glass-card" style={{ padding: 60, textAlign: 'center' }}>
          <Brain size={56} color="#475569" style={{ margin: '0 auto 16px' }} />
          <div style={{ fontWeight: 700, fontSize: '1.1rem', marginBottom: 8, color: 'var(--text-primary)' }}>No insights yet</div>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 24, maxWidth: 400, margin: '0 auto 24px' }}>
            Add some expenses and wellness logs first, then generate your first AI analysis.
          </p>
          <button onClick={handleGenerate} className="btn-primary">Generate My First Insight</button>
        </div>
      ) : (
        <>
          {/* Hero: Burnout Score + Main Recommendation */}
          <div className="glass-card" style={{ padding: 32, marginBottom: 24, borderColor: `${getRiskColor(latest.riskLevel)}40`, background: `linear-gradient(135deg, rgba(20,27,45,0.9), rgba(${latest.riskLevel === 'High' ? '244,63,94' : latest.riskLevel === 'Moderate' ? '245,158,11' : '16,185,129'},0.05))` }}>
            <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap', alignItems: 'center' }}>
              <BurnoutGauge score={latest.burnoutScore} risk={latest.riskLevel} />
              <div style={{ flex: 1, minWidth: 260 }}>
                <div style={{ fontWeight: 700, fontSize: '1.1rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Brain size={20} color="#a78bfa" /> AI Analysis
                </div>
                <p style={{ fontSize: '0.95rem', lineHeight: 1.7, color: '#e2e8f0', marginBottom: 16 }}>
                  {latest.recommendation}
                </p>
                <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  {latest.financialSummary && <>
                    <span>💰 Budget: {latest.financialSummary.budgetUtilization}% used</span>
                    <span>📅 {latest.financialSummary.daysRemaining} days left</span>
                    <span>📊 Daily: {formatCurrency(latest.financialSummary.dailyAllowance)}</span>
                  </>}
                  {latest.wellnessSummary && <>
                    <span>🌙 Sleep: {latest.wellnessSummary.avgSleep}h avg</span>
                    <span>⚡ Stress: {latest.wellnessSummary.avgStress}/10</span>
                  </>}
                </div>
                <div style={{ marginTop: 10, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Generated {formatRelativeDate(latest.generatedAt)} • {latest.triggerType?.replace('_', ' ')}
                </div>
              </div>
            </div>
          </div>

          {/* Insight Cards */}
          {latest.insights?.length > 0 && (
            <div style={{ marginBottom: 24 }}>
              <h2 style={{ fontWeight: 700, marginBottom: 16, fontSize: '1rem' }}>📋 Detailed Insights</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14 }}>
                {latest.insights.map((ins, i) => {
                  const cfg = severityConfig[ins.severity] || severityConfig.info
                  return (
                    <div key={i} style={{ padding: '16px 18px', background: cfg.bg, border: `1px solid ${cfg.border}`, borderRadius: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                        <span style={{ color: cfg.color }}>{cfg.icon}</span>
                        <span style={{ color: cfg.color, flexShrink: 0 }}>{typeIcon[ins.type]}</span>
                        <span style={{ fontWeight: 700, fontSize: '0.875rem', color: '#f1f5f9' }}>{ins.title}</span>
                      </div>
                      <p style={{ fontSize: '0.85rem', color: '#cbd5e1', lineHeight: 1.6 }}>{ins.message}</p>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* History */}
          {insights.length > 1 && (
            <div className="glass-card" style={{ padding: 24 }}>
              <h2 style={{ fontWeight: 700, marginBottom: 16, fontSize: '1rem' }}>📜 Insight History</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {insights.slice(1).map((ins, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px', background: 'rgba(255,255,255,0.04)', borderRadius: 10, border: '1px solid var(--border)' }}>
                    <div style={{
                      width: 10, height: 10, borderRadius: '50%',
                      background: getRiskColor(ins.riskLevel), flexShrink: 0,
                      boxShadow: `0 0 8px ${getRiskColor(ins.riskLevel)}60`,
                    }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.85rem', color: '#f1f5f9' }}>{ins.recommendation?.slice(0, 100)}...</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        Score: {ins.burnoutScore} • {formatRelativeDate(ins.generatedAt)}
                      </div>
                    </div>
                    <span style={{ color: getRiskColor(ins.riskLevel), fontWeight: 700, fontSize: '0.8rem', flexShrink: 0 }}>
                      {ins.riskLevel}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
