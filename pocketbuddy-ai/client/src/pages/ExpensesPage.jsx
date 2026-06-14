import { useState, useEffect, useRef } from 'react'
import api from '../services/api'
import { formatCurrency, getCategoryIcon, getCategoryColor, formatRelativeDate } from '../utils/helpers'
import { Plus, Pencil, Trash2, Mic, MicOff, Camera, X, Upload, Check, Filter } from 'lucide-react'
import toast from 'react-hot-toast'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'

const CATEGORIES = ['Food', 'Travel', 'Entertainment', 'Education', 'Shopping', 'Health', 'Other']

const initForm = { amount: '', category: 'Food', merchant: '', description: '', date: new Date().toISOString().split('T')[0], source: 'manual' }

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState([])
  const [monthly, setMonthly] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(initForm)
  const [editId, setEditId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [filterCat, setFilterCat] = useState('')
  // Voice
  const [recording, setRecording] = useState(false)
  const [voiceText, setVoiceText] = useState('')
  const [voiceLoading, setVoiceLoading] = useState(false)
  const [voiceProvider, setVoiceProvider] = useState('')
  const recognitionRef = useRef(null)
  // Screenshot
  const [showScreenshot, setShowScreenshot] = useState(false)
  const [screenshotFile, setScreenshotFile] = useState(null)
  const [screenshotPreview, setScreenshotPreview] = useState(null)
  const [screenshotLoading, setScreenshotLoading] = useState(false)
  const [screenshotResult, setScreenshotResult] = useState(null)

  const load = async () => {
    setLoading(true)
    try {
      const [expRes, monthRes] = await Promise.all([
        api.get('/expenses?limit=50'),
        api.get('/expenses/analytics/monthly'),
      ])
      setExpenses(expRes.data.expenses)
      setMonthly(monthRes.data.monthly)
    } catch { toast.error('Failed to load expenses') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  useEffect(() => {
    const onNativeResult = (event) => {
      const transcript = event.detail?.transcript || ''
      if (transcript) setVoiceText(transcript.trim())
      if (event.detail?.isFinal) setRecording(false)
    }
    const onNativeError = (event) => {
      setRecording(false)
      showVoiceError(event.detail?.error || 'unknown')
    }
    const onNativeStatus = (event) => {
      if (event.detail?.status === 'recording') setRecording(true)
      if (event.detail?.status === 'processing') setRecording(false)
    }

    window.addEventListener('pocketbuddyVoiceResult', onNativeResult)
    window.addEventListener('pocketbuddyVoiceError', onNativeError)
    window.addEventListener('pocketbuddyVoiceStatus', onNativeStatus)
    return () => {
      window.removeEventListener('pocketbuddyVoiceResult', onNativeResult)
      window.removeEventListener('pocketbuddyVoiceError', onNativeError)
      window.removeEventListener('pocketbuddyVoiceStatus', onNativeStatus)
    }
  }, [])

  const handleSave = async (e) => {
    e.preventDefault()
    if (!form.amount || isNaN(form.amount) || Number(form.amount) <= 0) return toast.error('Enter a valid amount')
    setSaving(true)
    try {
      if (editId) {
        await api.put(`/expenses/${editId}`, { ...form, amount: Number(form.amount) })
        toast.success('Expense updated!')
      } else {
        await api.post('/expenses', { ...form, amount: Number(form.amount) })
        toast.success('Expense added! 🎉')
      }
      setForm(initForm)
      setEditId(null)
      setShowForm(false)
      load()
    } catch { toast.error('Failed to save expense') }
    finally { setSaving(false) }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this expense?')) return
    try {
      await api.delete(`/expenses/${id}`)
      toast.success('Deleted')
      setExpenses(prev => prev.filter(e => e._id !== id))
    } catch { toast.error('Failed to delete') }
  }

  const handleEdit = (exp) => {
    setForm({ amount: exp.amount, category: exp.category, merchant: exp.merchant || '', description: exp.description || '', date: exp.date?.split('T')[0] || new Date().toISOString().split('T')[0], source: exp.source || 'manual' })
    setEditId(exp._id)
    setShowForm(true)
  }

  // Voice
  const isNativeVoiceAvailable = () =>
    typeof window !== 'undefined' &&
    window.VoiceRecognitionBridge &&
    typeof window.VoiceRecognitionBridge.startListening === 'function' &&
    (typeof window.VoiceRecognitionBridge.isAvailable !== 'function' || window.VoiceRecognitionBridge.isAvailable())

  const showVoiceError = (error) => {
    if (error === 'not-allowed') {
      toast.error('Microphone permission denied. Please allow mic access.')
    } else if (error === 'no-speech') {
      toast.error('No speech detected. Please try again.')
    } else if (error === 'network') {
      toast.error('Network error during voice recognition. Check your connection.')
    } else if (error === 'not-supported') {
      toast.error('Voice recognition is not available on this device.')
    } else {
      toast.error(`Voice error: ${error}`)
    }
  }

  const startVoice = () => {
    if (isNativeVoiceAvailable()) {
      setVoiceText('')
      setRecording(true)
      setVoiceProvider('android')
      window.VoiceRecognitionBridge.startListening('en-IN')
      return
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) return toast.error('Voice not supported in this browser. Use Chrome or Edge.')
    const rec = new SpeechRecognition()
    rec.lang = 'en-IN'
    rec.continuous = false
    rec.interimResults = true
    let finalTranscript = ''
    rec.onresult = (e) => {
      let interim = ''
      finalTranscript = ''
      for (let i = 0; i < e.results.length; i++) {
        if (e.results[i].isFinal) {
          finalTranscript += e.results[i][0].transcript
        } else {
          interim += e.results[i][0].transcript
        }
      }
      setVoiceText(finalTranscript || interim)
    }
    rec.onerror = (e) => {
      setRecording(false)
      showVoiceError(e.error)
    }
    rec.onend = () => {
      setRecording(false)
      // Auto-analyze if we have a final transcript
      if (finalTranscript.trim()) {
        setVoiceText(finalTranscript.trim())
      }
    }
    rec.start()
    recognitionRef.current = rec
    setRecording(true)
    setVoiceProvider('web')
    setVoiceText('')
  }

  const stopVoice = () => {
    if (voiceProvider === 'android' && window.VoiceRecognitionBridge?.stopListening) {
      window.VoiceRecognitionBridge.stopListening()
    } else {
      recognitionRef.current?.stop()
    }
    setRecording(false)
  }

  const analyzeVoice = async (textOverride) => {
    const textToAnalyze = (textOverride || voiceText).trim()
    if (!textToAnalyze) return toast.error('No voice input detected')
    setVoiceLoading(true)
    try {
      const res = await api.post('/ai/analyze-voice', { transcript: textToAnalyze })
      const { extracted } = res.data
      if (!extracted.amount || extracted.amount <= 0) {
        toast.error('Could not detect an amount. Please say something like "I spent 150 rupees on food"')
        return
      }
      setForm({ amount: extracted.amount, category: extracted.category || 'Other', merchant: extracted.merchant || '', description: extracted.description || textToAnalyze, date: new Date().toISOString().split('T')[0], source: 'voice' })
      setVoiceText('')
      setShowForm(true)
      toast.success(`Detected: ${formatCurrency(extracted.amount)} for ${extracted.category} 🎙️`)
    } catch (err) {
      const msg = err?.response?.data?.message || 'Could not parse voice input'
      toast.error(msg)
    }
    finally { setVoiceLoading(false) }
  }

  // Screenshot
  const handleScreenshotFile = (e) => {
    const file = e.target.files[0]
    if (!file) return
    setScreenshotFile(file)
    setScreenshotPreview(URL.createObjectURL(file))
    setScreenshotResult(null)
  }

  const analyzeScreenshot = async () => {
    if (!screenshotFile) return
    setScreenshotLoading(true)
    try {
      const fd = new FormData()
      fd.append('screenshot', screenshotFile)
      const res = await api.post('/ai/analyze-screenshot', fd)
      setScreenshotResult(res.data.extracted)
      toast.success('Transaction extracted! ✨')
    } catch (err) {
      const msg = err?.response?.data?.message || 'Could not analyze screenshot'
      toast.error(msg)
    }
    finally { setScreenshotLoading(false) }
  }

  const saveScreenshotExpense = async () => {
    if (!screenshotResult) return
    try {
      await api.post('/expenses', {
        amount: screenshotResult.amount,
        category: screenshotResult.category || 'Other',
        merchant: screenshotResult.merchant || '',
        description: screenshotResult.description || '',
        date: screenshotResult.date || new Date().toISOString().split('T')[0],
        source: 'screenshot',
      })
      toast.success('Expense saved! 🎉')
      setShowScreenshot(false)
      setScreenshotFile(null)
      setScreenshotPreview(null)
      setScreenshotResult(null)
      load()
    } catch { toast.error('Failed to save') }
  }

  const filtered = filterCat ? expenses.filter(e => e.category === filterCat) : expenses

  return (
    <div className="page-enter" style={{ maxWidth: 1100, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: 4 }}>Expenses 💳</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Track and manage your spending</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button onClick={() => setShowScreenshot(true)} className="btn-secondary">
            <Camera size={15} /> UPI Screenshot
          </button>
          <button onClick={() => { setForm(initForm); setEditId(null); setShowForm(true) }} className="btn-primary">
            <Plus size={15} /> Add Expense
          </button>
        </div>
      </div>

      {/* Voice Logger */}
      <div className="glass-card" style={{ padding: 20, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button id="voice-btn" onClick={recording ? stopVoice : startVoice}
            style={{
              width: 46, height: 46,
              background: recording ? 'rgba(244,63,94,0.2)' : 'rgba(124,58,237,0.2)',
              border: `2px solid ${recording ? '#f43f5e' : '#7c3aed'}`,
              borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer',
              animation: recording ? 'pulse-glow 1s ease-in-out infinite' : 'none',
            }}>
            {recording ? <MicOff size={20} color="#f43f5e" /> : <Mic size={20} color="#a78bfa" />}
          </button>
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 700 }}>Voice Expense Logger</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Say "I spent 120 rupees on Maggi"</div>
          </div>
        </div>
        {recording && (
          <div style={{ display: 'flex', gap: 3, alignItems: 'center' }}>
            {[1,2,3,4,5].map(i => (
              <div key={i} className="wave-bar" style={{ height: 20 + Math.random() * 20, animationDelay: `${i * 0.1}s` }} />
            ))}
          </div>
        )}
        {voiceText && (
          <div style={{ flex: 1, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ fontSize: '0.875rem', color: '#f1f5f9', fontStyle: 'italic', flex: 1 }}>"{voiceText}"</div>
            <button onClick={() => analyzeVoice()} disabled={voiceLoading} className="btn-primary" style={{ padding: '8px 14px', fontSize: '0.8rem' }}>
              {voiceLoading ? '...' : 'Extract & Add'}
            </button>
            <button onClick={() => setVoiceText('')} className="btn-secondary" style={{ padding: '8px 10px' }}><X size={14} /></button>
          </div>
        )}
      </div>

      {/* Monthly Chart */}
      <div className="glass-card" style={{ padding: 24, marginBottom: 20 }}>
        <div style={{ fontWeight: 700, marginBottom: 16, fontSize: '0.95rem' }}>Monthly Spending Trend</div>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={monthly}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="monthName" tick={{ fontSize: 11, fill: '#64748b' }} />
            <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={v => `₹${v >= 1000 ? (v/1000).toFixed(0)+'k' : v}`} />
            <Tooltip formatter={(v) => formatCurrency(v)} contentStyle={{ background: '#141b2d', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, color: '#f1f5f9' }} />
            <Bar dataKey="total" fill="url(#barGrad)" radius={[6,6,0,0]} name="Spent" />
            <defs>
              <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7c3aed" />
                <stop offset="100%" stopColor="#06b6d4" />
              </linearGradient>
            </defs>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Filter */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        <button onClick={() => setFilterCat('')} className={filterCat === '' ? 'btn-primary' : 'btn-secondary'} style={{ padding: '6px 14px', fontSize: '0.8rem' }}>All</button>
        {CATEGORIES.map(c => (
          <button key={c} onClick={() => setFilterCat(c)} className={filterCat === c ? 'btn-primary' : 'btn-secondary'} style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
            {getCategoryIcon(c)} {c}
          </button>
        ))}
      </div>

      {/* Expense List */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height: 64 }} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card" style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
          No expenses yet. Add your first expense! 💰
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.map(exp => (
            <div key={exp._id} className="glass-card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <div style={{ width: 42, height: 42, background: `${getCategoryColor(exp.category)}20`, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.3rem', flexShrink: 0 }}>
                {getCategoryIcon(exp.category)}
              </div>
              <div style={{ flex: 1, minWidth: 140 }}>
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{exp.merchant || exp.description || exp.category}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', gap: 8 }}>
                  <span>{exp.category}</span>
                  <span>•</span>
                  <span>{formatRelativeDate(exp.date)}</span>
                  {exp.source !== 'manual' && <span className={`badge ${exp.source === 'voice' ? 'badge-violet' : 'badge-cyan'}`} style={{ fontSize: '0.65rem', padding: '1px 6px' }}>{exp.source}</span>}
                </div>
              </div>
              <div style={{ fontWeight: 800, color: '#f43f5e', fontSize: '1rem' }}>-{formatCurrency(exp.amount)}</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => handleEdit(exp)} className="btn-secondary" style={{ padding: '6px 10px' }}><Pencil size={14} /></button>
                <button onClick={() => handleDelete(exp._id)} className="btn-danger" style={{ padding: '6px 10px' }}><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div className="glass-card" style={{ width: '100%', maxWidth: 460, padding: 28 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
              <h2 style={{ fontWeight: 800, fontSize: '1.1rem' }}>{editId ? 'Edit Expense' : 'Add Expense'}</h2>
              <button onClick={() => { setShowForm(false); setEditId(null) }} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label className="input-label">Amount (₹)</label>
                <input id="exp-amount" type="number" className="input-field" placeholder="e.g. 250" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} required min="1" />
              </div>
              <div>
                <label className="input-label">Category</label>
                <select id="exp-category" className="input-field" value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))}>
                  {CATEGORIES.map(c => <option key={c} value={c}>{getCategoryIcon(c)} {c}</option>)}
                </select>
              </div>
              <div>
                <label className="input-label">Merchant / Place</label>
                <input id="exp-merchant" type="text" className="input-field" placeholder="e.g. Zomato, Canteen" value={form.merchant} onChange={e => setForm(p => ({ ...p, merchant: e.target.value }))} />
              </div>
              <div>
                <label className="input-label">Description</label>
                <input id="exp-desc" type="text" className="input-field" placeholder="What was it for?" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
              </div>
              <div>
                <label className="input-label">Date</label>
                <input id="exp-date" type="date" className="input-field" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" onClick={() => { setShowForm(false); setEditId(null) }} className="btn-secondary" style={{ flex: 1, justifyContent: 'center' }}>Cancel</button>
                <button id="exp-save" type="submit" className="btn-primary" disabled={saving} style={{ flex: 1, justifyContent: 'center' }}>
                  {saving ? '...' : editId ? <><Check size={15} /> Update</> : <><Plus size={15} /> Save</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Screenshot Modal */}
      {showScreenshot && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div className="glass-card" style={{ width: '100%', maxWidth: 480, padding: 28 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ fontWeight: 800, fontSize: '1.1rem' }}>📸 UPI Screenshot Analyzer</h2>
              <button onClick={() => { setShowScreenshot(false); setScreenshotFile(null); setScreenshotPreview(null); setScreenshotResult(null) }} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 20 }}>
              Upload a GPay, PhonePe, or Paytm screenshot. Gemini Vision will extract the transaction details automatically.
            </p>

            {!screenshotPreview ? (
              <label style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 32, border: '2px dashed rgba(124,58,237,0.4)', borderRadius: 14, cursor: 'pointer', background: 'rgba(124,58,237,0.05)', transition: 'all 0.3s' }}>
                <Upload size={36} color="#7c3aed" />
                <div style={{ fontWeight: 600 }}>Click to upload screenshot</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>JPG, PNG, WebP — max 10MB</div>
                <input id="screenshot-upload" type="file" accept="image/*" onChange={handleScreenshotFile} style={{ display: 'none' }} />
              </label>
            ) : (
              <div>
                <img src={screenshotPreview} alt="Preview" style={{ width: '100%', maxHeight: 280, objectFit: 'contain', borderRadius: 10, border: '1px solid var(--border)', marginBottom: 14 }} />
                {screenshotResult ? (
                  <div style={{ padding: 16, background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: 10, marginBottom: 14 }}>
                    <div style={{ fontWeight: 700, color: '#34d399', marginBottom: 10 }}>✅ Extracted Transaction</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: '0.875rem' }}>
                      <div><span style={{ color: 'var(--text-secondary)' }}>Amount: </span><strong>{formatCurrency(screenshotResult.amount)}</strong></div>
                      <div><span style={{ color: 'var(--text-secondary)' }}>Category: </span><strong>{screenshotResult.category}</strong></div>
                      <div><span style={{ color: 'var(--text-secondary)' }}>Merchant: </span><strong>{screenshotResult.merchant || '—'}</strong></div>
                      <div><span style={{ color: 'var(--text-secondary)' }}>Date: </span><strong>{screenshotResult.date || 'Today'}</strong></div>
                    </div>
                  </div>
                ) : null}
                <div style={{ display: 'flex', gap: 10 }}>
                  <button onClick={() => { setScreenshotFile(null); setScreenshotPreview(null); setScreenshotResult(null) }} className="btn-secondary" style={{ flex: 1, justifyContent: 'center' }}>
                    <X size={14} /> Clear
                  </button>
                  {!screenshotResult ? (
                    <button id="analyze-btn" onClick={analyzeScreenshot} disabled={screenshotLoading} className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>
                      {screenshotLoading ? '🔍 Analyzing...' : '🔍 Analyze'}
                    </button>
                  ) : (
                    <button id="save-screenshot-btn" onClick={saveScreenshotExpense} className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>
                      <Check size={15} /> Save Expense
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
