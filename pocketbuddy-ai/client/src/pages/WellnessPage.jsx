import { useState, useEffect } from 'react'
import api from '../services/api'
import { getMoodLabel, getMoodEmoji, getStressLabel, formatDate } from '../utils/helpers'
import { Heart, Moon, Zap, Trash2, Activity, Watch } from 'lucide-react'
import toast from 'react-hot-toast'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import SmartWatchSync from '../components/SmartWatchSync'

const MOODS = [1, 2, 3, 4, 5]

const TABS = [
  { key: 'checkin',  label: '📝 Daily Check-In', icon: <Heart size={15} /> },
  { key: 'smartwatch', label: '⌚ Smartwatch Sync', icon: <Watch size={15} /> },
  { key: 'trends',   label: '📈 Trends',          icon: <Activity size={15} /> },
]

export default function WellnessPage() {
  const [activeTab, setActiveTab] = useState('checkin')
  const [trends, setTrends] = useState(null)
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ sleepHours: 7, stressLevel: 5, mood: 3, notes: '' })
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const [trendRes, histRes] = await Promise.all([
        api.get('/wellness/trends?days=14'),
        api.get('/wellness/history?days=14'),
      ])
      setTrends(trendRes.data)
      setHistory(histRes.data.logs)
    } catch { toast.error('Failed to load wellness data') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const handleLog = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.post('/wellness', form)
      toast.success('Wellness logged! 🌙')
      setForm({ sleepHours: 7, stressLevel: 5, mood: 3, notes: '' })
      load()
    } catch { toast.error('Failed to log wellness') }
    finally { setSaving(false) }
  }

  const handleDelete = async (id) => {
    try {
      await api.delete(`/wellness/${id}`)
      toast.success('Entry deleted')
      setHistory(prev => prev.filter(h => h._id !== id))
    } catch { toast.error('Failed to delete') }
  }

  const sleepColor = (hrs) => hrs >= 7 ? '#34d399' : hrs >= 6 ? '#fbbf24' : '#fb7185'
  const stressColor = (s) => s <= 3 ? '#34d399' : s <= 6 ? '#fbbf24' : '#fb7185'

  return (
    <div className="page-enter" style={{ maxWidth: 1100, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: 4 }}>Wellness Tracker 🧘</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
          Monitor sleep, stress & mood — manual or via smartwatch
        </p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 24, borderBottom: '1px solid var(--border)', paddingBottom: 0 }}>
        {TABS.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            style={{
              display: 'flex', alignItems: 'center', gap: 7,
              padding: '10px 18px',
              borderRadius: '10px 10px 0 0',
              border: 'none',
              borderBottom: activeTab === tab.key ? '2px solid #7c3aed' : '2px solid transparent',
              background: activeTab === tab.key ? 'rgba(124,58,237,0.1)' : 'transparent',
              color: activeTab === tab.key ? '#a78bfa' : 'var(--text-secondary)',
              cursor: 'pointer',
              fontWeight: activeTab === tab.key ? 700 : 400,
              fontSize: '0.85rem',
              transition: 'all 0.2s',
            }}>
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* ── Tab: Daily Check-In ── */}
      {activeTab === 'checkin' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
          {/* Log Form */}
          <div className="glass-card" style={{ padding: 26 }}>
            <h2 style={{ fontWeight: 700, marginBottom: 20, fontSize: '1rem' }}>📝 Today's Check-In</h2>
            <form onSubmit={handleLog} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {/* Sleep */}
              <div>
                <label className="input-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Moon size={14} /> Sleep Hours: <strong style={{ color: sleepColor(form.sleepHours) }}>{form.sleepHours} hrs</strong>
                </label>
                <input id="sleep-slider" type="range" min="0" max="12" step="0.5" value={form.sleepHours}
                  onChange={e => setForm(p => ({ ...p, sleepHours: parseFloat(e.target.value) }))}
                  style={{ width: '100%', accentColor: sleepColor(form.sleepHours), cursor: 'pointer' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                  <span>0 hrs</span><span>6 hrs</span><span>12 hrs</span>
                </div>
              </div>

              {/* Stress */}
              <div>
                <label className="input-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Zap size={14} /> Stress Level: <strong style={{ color: stressColor(form.stressLevel) }}>{form.stressLevel}/10 ({getStressLabel(form.stressLevel)})</strong>
                </label>
                <input id="stress-slider" type="range" min="1" max="10" step="1" value={form.stressLevel}
                  onChange={e => setForm(p => ({ ...p, stressLevel: parseInt(e.target.value) }))}
                  style={{ width: '100%', accentColor: stressColor(form.stressLevel), cursor: 'pointer' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                  <span>😌 Calm</span><span>😰 High</span>
                </div>
              </div>

              {/* Mood */}
              <div>
                <label className="input-label"><Heart size={14} style={{ display: 'inline', marginRight: 6 }} />Mood</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {MOODS.map(m => (
                    <button key={m} type="button" id={`mood-${m}`}
                      onClick={() => setForm(p => ({ ...p, mood: m }))}
                      style={{
                        flex: 1, padding: '10px 0', borderRadius: 10,
                        border: `2px solid ${form.mood === m ? '#7c3aed' : 'var(--border)'}`,
                        background: form.mood === m ? 'rgba(124,58,237,0.2)' : 'rgba(255,255,255,0.04)',
                        cursor: 'pointer', fontSize: '1.3rem', transition: 'all 0.2s',
                        transform: form.mood === m ? 'scale(1.1)' : 'scale(1)',
                      }}>
                      {getMoodEmoji(m)}
                    </button>
                  ))}
                </div>
                <div style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 6 }}>
                  {getMoodLabel(form.mood)}
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="input-label">Notes (optional)</label>
                <textarea id="wellness-notes" className="input-field"
                  placeholder="How are you feeling today? Any major events?"
                  value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                  rows={3} style={{ resize: 'vertical' }} />
              </div>

              <button id="wellness-log-btn" type="submit" className="btn-primary" disabled={saving} style={{ justifyContent: 'center', padding: '12px' }}>
                {saving ? '...' : '✅ Log Wellness'}
              </button>
            </form>
          </div>

          {/* Averages + Recent */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {trends?.averages && (
              <div className="glass-card" style={{ padding: 20 }}>
                <h3 style={{ fontWeight: 700, marginBottom: 16, fontSize: '0.9rem' }}>14-Day Averages</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>🌙 Avg Sleep</span>
                    <span style={{ fontWeight: 700, color: sleepColor(trends.averages.avgSleep) }}>{trends.averages.avgSleep} hrs</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>⚡ Avg Stress</span>
                    <span style={{ fontWeight: 700, color: stressColor(trends.averages.avgStress) }}>{trends.averages.avgStress}/10</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>❤️ Avg Mood</span>
                    <span style={{ fontWeight: 700, color: '#a78bfa' }}>{getMoodEmoji(Math.round(trends.averages.avgMood))} {getMoodLabel(Math.round(trends.averages.avgMood))}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Tip box */}
            <div style={{ padding: '14px 16px', background: 'rgba(124,58,237,0.08)', border: '1px solid rgba(124,58,237,0.2)', borderRadius: 12, fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
              <strong style={{ color: '#a78bfa' }}>💡 Tip:</strong> Have a smartwatch? Switch to the <strong style={{ color: '#f1f5f9' }}>⌚ Smartwatch Sync</strong> tab to automatically import your sleep, steps, and heart rate data.
            </div>

            {/* Recent entries */}
            <div className="glass-card" style={{ padding: 20, flex: 1 }}>
              <h3 style={{ fontWeight: 700, marginBottom: 14, fontSize: '0.9rem' }}>Recent Entries</h3>
              {history.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem', textAlign: 'center', padding: '20px 0' }}>No wellness logs yet</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 320, overflowY: 'auto' }}>
                  {history.slice(0, 10).map(log => (
                    <div key={log._id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', background: 'rgba(255,255,255,0.04)', borderRadius: 10, border: '1px solid var(--border)' }}>
                      <span style={{ fontSize: '1.2rem' }}>{getMoodEmoji(log.mood)}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '0.8rem', color: '#f1f5f9' }}>
                          🌙 {log.sleepHours}h &nbsp; ⚡ {log.stressLevel}/10
                          {log.steps > 0 && <> &nbsp; 👟 {log.steps.toLocaleString('en-IN')}</>}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', gap: 6, alignItems: 'center' }}>
                          {formatDate(log.date)}
                          {log.source !== 'manual' && (
                            <span style={{ padding: '1px 6px', background: log.source === 'health_connect' ? 'rgba(16,185,129,0.15)' : 'rgba(6,182,212,0.15)', color: log.source === 'health_connect' ? '#34d399' : '#22d3ee', borderRadius: 6, fontSize: '0.65rem', fontWeight: 600 }}>
                              {log.source === 'health_connect' ? '⌚ Live' : '🔵 Simulated'}
                            </span>
                          )}
                        </div>
                      </div>
                      <button onClick={() => handleDelete(log._id)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Tab: Smartwatch Sync ── */}
      {activeTab === 'smartwatch' && (
        <SmartWatchSync onSynced={() => { load(); setActiveTab('trends') }} />
      )}

      {/* ── Tab: Trends ── */}
      {activeTab === 'trends' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {loading ? (
            <div className="skeleton" style={{ height: 280 }} />
          ) : trends?.trends?.length > 0 ? (
            <>
              <div className="glass-card" style={{ padding: 24 }}>
                <h3 style={{ fontWeight: 700, marginBottom: 16, fontSize: '0.95rem' }}>14-Day Sleep & Stress Trend</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={trends.trends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={d => d.slice(5)} />
                    <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                    <Tooltip contentStyle={{ background: '#141b2d', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, color: '#f1f5f9', fontSize: '0.8rem' }} />
                    <Legend wrapperStyle={{ fontSize: '0.8rem', color: '#94a3b8' }} />
                    <Line type="monotone" dataKey="sleepHours" stroke="#06b6d4" strokeWidth={2.5} dot={{ r: 4, fill: '#06b6d4' }} name="Sleep (hrs)" />
                    <Line type="monotone" dataKey="sleepScore" stroke="#8b5cf6" strokeWidth={2.5} dot={{ r: 4, fill: '#8b5cf6' }} name="Sleep Score" />
                    <Line type="monotone" dataKey="stressLevel" stroke="#f43f5e" strokeWidth={2.5} dot={{ r: 4, fill: '#f43f5e' }} name="Stress /10" />
                    <Line type="monotone" dataKey="mood" stroke="#a78bfa" strokeWidth={2.5} dot={{ r: 4, fill: '#a78bfa' }} name="Mood /5" />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Steps trend */}
              {trends.trends.some(t => t.steps > 0) && (
                <div className="glass-card" style={{ padding: 24 }}>
                  <h3 style={{ fontWeight: 700, marginBottom: 16, fontSize: '0.95rem' }}>👟 Daily Steps (from Smartwatch)</h3>
                  <ResponsiveContainer width="100%" height={160}>
                    <LineChart data={trends.trends}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={d => d.slice(5)} />
                      <YAxis tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={v => v >= 1000 ? `${(v/1000).toFixed(0)}k` : v} />
                      <Tooltip contentStyle={{ background: '#141b2d', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, color: '#f1f5f9', fontSize: '0.8rem' }} formatter={v => [v.toLocaleString('en-IN'), 'Steps']} />
                      <Line type="monotone" dataKey="steps" stroke="#10b981" strokeWidth={2.5} dot={{ r: 4, fill: '#10b981' }} name="Steps" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </>
          ) : (
            <div className="glass-card" style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
              <Activity size={48} color="#475569" style={{ margin: '0 auto 16px' }} />
              <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>No trend data yet</div>
              <p style={{ marginBottom: 20 }}>Log a few days of wellness or sync your smartwatch to see trends</p>
              <button onClick={() => setActiveTab('smartwatch')} className="btn-primary">⌚ Sync Smartwatch</button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
