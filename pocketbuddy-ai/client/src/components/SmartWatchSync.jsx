import { useState } from 'react'
import api from '../services/api'
import toast from 'react-hot-toast'
import { isHealthConnectBridgeAvailable, readHealthConnectFromBridge } from '../services/healthConnect'

const DEVICES = [
  { key: 'MI_BAND',       icon: '📿', name: 'Mi Band / Smart Band', brand: 'Xiaomi',   color: '#f97316' },
  { key: 'GALAXY_WATCH',  icon: '⌚', name: 'Galaxy Watch',          brand: 'Samsung',  color: '#3b82f6' },
  { key: 'NOISE_COLORFIT',icon: '🎯', name: 'Noise ColorFit',        brand: 'Noise',    color: '#8b5cf6' },
  { key: 'BOAT_WAVE',     icon: '🚢', name: 'boAt Wave / Storm',     brand: 'boAt',     color: '#06b6d4' },
  { key: 'REALME_WATCH',  icon: '🔵', name: 'Realme Watch',          brand: 'Realme',   color: '#f59e0b' },
  { key: 'FITBIT',        icon: '💪', name: 'Fitbit',                brand: 'Fitbit',   color: '#10b981' },
]

const SleepBar = ({ label, minutes, color, total }) => {
  const pct = total > 0 ? Math.round((minutes / total) * 100) : 0
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
      <div style={{ width: 72, fontSize: '0.72rem', color: 'var(--text-secondary)', textAlign: 'right', flexShrink: 0 }}>{label}</div>
      <div style={{ flex: 1, height: 8, background: 'rgba(255,255,255,0.07)', borderRadius: 999, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 999, transition: 'width 1s ease' }} />
      </div>
      <div style={{ width: 52, fontSize: '0.72rem', color: '#f1f5f9', textAlign: 'right', flexShrink: 0 }}>{Math.round(minutes)}m ({pct}%)</div>
    </div>
  )
}

const StatPill = ({ icon, label, value, color }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, padding: '12px 16px', background: `${color}15`, border: `1px solid ${color}30`, borderRadius: 12, flex: 1, minWidth: 90 }}>
    <div style={{ fontSize: '1.4rem' }}>{icon}</div>
    <div style={{ fontSize: '1rem', fontWeight: 800, color }}>{value}</div>
    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textAlign: 'center' }}>{label}</div>
  </div>
)

export default function SmartWatchSync({ onSynced }) {
  const [selectedDevice, setSelectedDevice] = useState('MI_BAND')
  const [syncing, setSyncing] = useState(false)
  const [syncResult, setSyncResult] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [animStep, setAnimStep] = useState(0)

  const device = DEVICES.find(d => d.key === selectedDevice)

  const handleSync = async () => {
    setSyncing(true)
    setSyncResult(null)
    setSaved(false)
    setAnimStep(0)

    // Animated steps
    const steps = ['Scanning for device...', 'Connecting via Bluetooth...', 'Reading sleep data...', 'Reading activity data...', 'Finalizing...']
    for (let i = 0; i < steps.length; i++) {
      await new Promise(r => setTimeout(r, 500))
      setAnimStep(i + 1)
    }

    try {
      const result = isHealthConnectBridgeAvailable()
        ? await readHealthConnectFromBridge({ deviceType: selectedDevice, deviceInfo: device, days: 7 })
        : (await api.get(`/wellness/health-connect/sync?deviceType=${selectedDevice}&days=7`)).data

      setSyncResult(result)
      toast.success(`✅ Synced ${result.data?.length || 0} days from ${result.deviceInfo?.name || device.name}!`)
    } catch (err) {
      toast.error(err?.message || 'Sync failed — check connection and try again')
    } finally {
      setSyncing(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      if (syncResult?.isLive) {
        await api.post('/wellness/health-connect/import', {
          deviceType: selectedDevice,
          deviceInfo: syncResult.deviceInfo,
          data: syncResult.data || [],
        })
      } else {
        await api.get(`/wellness/health-connect/sync?deviceType=${selectedDevice}&days=7&save=true`)
      }
      setSaved(true)
      toast.success('✅ Smartwatch data saved to your wellness history!')
      onSynced?.()
    } catch {
      toast.error('Failed to save data')
    } finally {
      setSaving(false)
    }
  }

  const sum = syncResult?.summary
  const days = syncResult?.data || []

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* Device Picker */}
      <div className="glass-card" style={{ padding: 24 }}>
        <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: 4 }}>⌚ Select Your Smartwatch</div>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 18 }}>
          Choose your device to sync sleep, steps, and activity data
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
          {DEVICES.map(d => (
            <button key={d.key} onClick={() => { setSelectedDevice(d.key); setSyncResult(null); setSaved(false) }}
              style={{
                padding: '12px 10px',
                borderRadius: 12,
                border: `2px solid ${selectedDevice === d.key ? d.color : 'var(--border)'}`,
                background: selectedDevice === d.key ? `${d.color}18` : 'rgba(255,255,255,0.03)',
                cursor: 'pointer',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                transition: 'all 0.2s',
                transform: selectedDevice === d.key ? 'scale(1.04)' : 'scale(1)',
              }}>
              <div style={{ fontSize: '1.6rem' }}>{d.icon}</div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: selectedDevice === d.key ? d.color : 'var(--text-secondary)' }}>{d.name}</div>
              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{d.brand}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Sync Panel */}
      <div className="glass-card" style={{ padding: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
          <div style={{ width: 52, height: 52, background: `${device.color}20`, border: `2px solid ${device.color}40`, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.8rem', flexShrink: 0 }}>
            {device.icon}
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '1rem' }}>{device.name}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              {syncing ? 'Connecting...' : syncResult ? (syncResult.isLive ? '🟢 Live Health Connect' : '🔵 Simulation Mode') : 'Ready to sync'}
            </div>
          </div>
          <button onClick={handleSync} disabled={syncing}
            className="btn-primary"
            style={{ marginLeft: 'auto', padding: '10px 20px', background: syncing ? 'rgba(255,255,255,0.08)' : `linear-gradient(135deg, ${device.color}, ${device.color}99)`, flexShrink: 0 }}>
            {syncing ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
                Syncing...
              </div>
            ) : '🔄 Sync Now'}
          </button>
        </div>

        {/* Animation Steps */}
        {syncing && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
            {['Scanning for device', 'Connecting via Bluetooth', 'Reading sleep data', 'Reading activity data', 'Finalizing'].map((step, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.82rem' }}>
                <div style={{
                  width: 18, height: 18, borderRadius: '50%', flexShrink: 0,
                  background: animStep > i ? '#10b981' : animStep === i ? device.color : 'rgba(255,255,255,0.08)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'background 0.3s',
                }}>
                  {animStep > i && <span style={{ fontSize: '0.6rem' }}>✓</span>}
                  {animStep === i && <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'white', animation: 'pulse-glow 0.8s ease-in-out infinite' }} />}
                </div>
                <span style={{ color: animStep > i ? '#34d399' : animStep === i ? '#f1f5f9' : 'var(--text-muted)' }}>{step}</span>
              </div>
            ))}
          </div>
        )}

        {/* Mode badge */}
        {syncResult && !syncing && (
          <div style={{ padding: '8px 14px', background: syncResult.isLive ? 'rgba(16,185,129,0.1)' : 'rgba(6,182,212,0.1)', border: `1px solid ${syncResult.isLive ? 'rgba(16,185,129,0.3)' : 'rgba(6,182,212,0.3)'}`, borderRadius: 8, fontSize: '0.8rem', color: syncResult.isLive ? '#34d399' : '#22d3ee', marginBottom: 16 }}>
            {syncResult.modeLabel} — {syncResult.message}
          </div>
        )}
      </div>

      {/* Summary Cards */}
      {syncResult && sum && (
        <div className="glass-card" style={{ padding: 24 }}>
          <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: 16 }}>📊 7-Day Summary</div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 20 }}>
            <StatPill icon="🌙" label="Avg Sleep" value={`${sum.avgSleep}h`} color="#06b6d4" />
            <StatPill icon="👟" label="Avg Steps" value={sum.avgSteps.toLocaleString('en-IN')} color="#10b981" />
            <StatPill icon="❤️" label="Avg HR" value={`${sum.avgHeartRate} bpm`} color="#f43f5e" />
            <StatPill icon="🔥" label="Calories" value={sum.totalCalories.toLocaleString('en-IN')} color="#f59e0b" />
            <StatPill icon="💤" label="Sleep Score" value={`${sum.avgSleepScore}/100`} color="#8b5cf6" />
          </div>

          {/* Daily breakdown table */}
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
              <thead>
                <tr style={{ color: 'var(--text-secondary)', textAlign: 'left' }}>
                  {['Date', 'Sleep', 'Score', 'Deep', 'REM', 'Steps', 'HR', 'Cals'].map(h => (
                    <th key={h} style={{ padding: '6px 10px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {days.map((d, i) => {
                  const sleepColor = d.sleepHours >= 7 ? '#34d399' : d.sleepHours >= 6 ? '#fbbf24' : '#fb7185'
                  return (
                    <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', transition: 'background 0.15s' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                      <td style={{ padding: '8px 10px', color: 'var(--text-secondary)' }}>{new Date(d.date).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' })}</td>
                      <td style={{ padding: '8px 10px', fontWeight: 700, color: sleepColor }}>{d.sleepHours}h</td>
                      <td style={{ padding: '8px 10px', color: '#a78bfa' }}>{d.sleepScore}</td>
                      <td style={{ padding: '8px 10px', color: '#8b5cf6' }}>{d.deepSleepMinutes}m</td>
                      <td style={{ padding: '8px 10px', color: '#06b6d4' }}>{d.remSleepMinutes}m</td>
                      <td style={{ padding: '8px 10px', color: '#10b981' }}>{d.steps?.toLocaleString('en-IN')}</td>
                      <td style={{ padding: '8px 10px', color: '#f43f5e' }}>{d.heartRateAvg} bpm</td>
                      <td style={{ padding: '8px 10px', color: '#f59e0b' }}>{d.calories}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Sleep stage breakdown (last day) */}
          {days.length > 0 && (() => {
            const latest = days[days.length - 1]
            const totalSleepMins = latest.sleepHours * 60
            return (
              <div style={{ marginTop: 20, padding: 16, background: 'rgba(255,255,255,0.04)', borderRadius: 12 }}>
                <div style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: 12 }}>
                  😴 Last Night's Sleep Stages
                  <span style={{ color: 'var(--text-muted)', fontWeight: 400, marginLeft: 8 }}>{latest.sleepHours}h total</span>
                </div>
                <SleepBar label="Deep Sleep" minutes={latest.deepSleepMinutes} color="#7c3aed" total={totalSleepMins} />
                <SleepBar label="REM Sleep" minutes={latest.remSleepMinutes} color="#06b6d4" total={totalSleepMins} />
                <SleepBar label="Light Sleep" minutes={latest.lightSleepMinutes} color="#475569" total={totalSleepMins} />
              </div>
            )
          })()}

          {/* Save Button */}
          {!saved ? (
            <button onClick={handleSave} disabled={saving} className="btn-primary" style={{ marginTop: 16, width: '100%', justifyContent: 'center', padding: 13, fontSize: '0.95rem' }}>
              {saving
                ? <><div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} /> Saving...</>
                : `💾 Import to Wellness History`}
            </button>
          ) : (
            <div style={{ marginTop: 16, padding: '12px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: 10, textAlign: 'center', color: '#34d399', fontWeight: 600 }}>
              ✅ Data imported! Check your Wellness trends now.
            </div>
          )}
        </div>
      )}

      {/* Info notice */}
      <div style={{ padding: '12px 16px', background: 'rgba(124,58,237,0.08)', border: '1px solid rgba(124,58,237,0.2)', borderRadius: 10, fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
        <strong style={{ color: '#a78bfa' }}>ℹ️ About Health Connect Integration</strong><br />
        On <strong>web browsers</strong>: uses realistic simulation mode with your selected device patterns.<br />
        On <strong>Android</strong> (with PocketBuddy app): reads real data from Health Connect API — sleep duration, steps, heart rate, and activity.
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
