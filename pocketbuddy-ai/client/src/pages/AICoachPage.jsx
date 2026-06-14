import { useState, useEffect, useRef } from 'react'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { Bot, Send, User, Sparkles, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'

const SUGGESTIONS = [
  "How can I save money this month?",
  "I'm stressed about exams. Help me.",
  "What can I eat under ₹100?",
  "How do I improve my sleep?",
  "Give me a weekly budget plan",
  "I spent too much on food. Tips?",
]

export default function AICoachPage() {
  const { user } = useAuth()
  const [messages, setMessages] = useState([
    {
      role: 'model',
      content: `Hey ${user?.name?.split(' ')[0] || 'there'}! 👋 I'm your PocketBuddy AI Coach, powered by Gemini.\n\nI can help you with:\n• 💰 Budget planning & saving tips\n• 📚 Exam stress management\n• 🍔 Food recommendations on a budget\n• 😴 Sleep & wellness advice\n• ⏰ Time management\n\nWhat's on your mind today?`,
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async (text) => {
    const msg = (text || input).trim()
    if (!msg) return
    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: msg }])
    setLoading(true)
    try {
      // Build history excluding the first system message
      const history = messages.slice(1).map(m => ({ role: m.role, content: m.content }))
      const res = await api.post('/ai/chat', { message: msg, conversationHistory: history })
      setMessages(prev => [...prev, { role: 'model', content: res.data.response }])
    } catch {
      setMessages(prev => [...prev, { role: 'model', content: "I'm having trouble connecting right now. Please check your Gemini API key and try again. 🙏" }])
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  const clearChat = () => {
    setMessages([{
      role: 'model',
      content: `Chat cleared! 🧹 What can I help you with, ${user?.name?.split(' ')[0]}?`,
    }])
  }

  return (
    <div className="page-enter" style={{ maxWidth: 860, margin: '0 auto', height: 'calc(100vh - 96px)', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 42, height: 42, background: 'linear-gradient(135deg,#7c3aed,#06b6d4)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Bot size={22} color="white" />
          </div>
          <div>
            <h1 style={{ fontSize: '1.3rem', fontWeight: 800 }}>AI Coach 🤖</h1>
            <div style={{ fontSize: '0.75rem', color: '#34d399', display: 'flex', alignItems: 'center', gap: 4 }}>
              <div style={{ width: 6, height: 6, background: '#34d399', borderRadius: '50%' }} />
              Gemini AI • Online
            </div>
          </div>
        </div>
        <button onClick={clearChat} className="btn-secondary" style={{ padding: '8px 14px', fontSize: '0.8rem' }}>
          <RefreshCw size={14} /> Clear Chat
        </button>
      </div>

      {/* Suggestions */}
      {messages.length <= 1 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14, flexShrink: 0 }}>
          {SUGGESTIONS.map(s => (
            <button key={s} onClick={() => send(s)} className="btn-secondary" style={{ padding: '6px 12px', fontSize: '0.78rem', borderRadius: 20 }}>
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Chat window */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        padding: '4px 2px',
        marginBottom: 12,
      }}>
        {messages.map((msg, i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, flexDirection: msg.role === 'user' ? 'row-reverse' : 'row' }}>
              {/* Avatar */}
              <div style={{
                width: 30, height: 30, borderRadius: '50%', flexShrink: 0,
                background: msg.role === 'user' ? 'linear-gradient(135deg,#7c3aed,#5b21b6)' : 'linear-gradient(135deg,#06b6d4,#0891b2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {msg.role === 'user' ? <User size={15} color="white" /> : <Sparkles size={15} color="white" />}
              </div>

              {/* Bubble */}
              <div className={msg.role === 'user' ? 'chat-user' : 'chat-ai'}>
                <div style={{ fontSize: '0.875rem', lineHeight: 1.65, whiteSpace: 'pre-wrap', color: '#f1f5f9' }}>
                  {msg.content}
                </div>
              </div>
            </div>
          </div>
        ))}

        {/* Loading bubble */}
        {loading && (
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
            <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'linear-gradient(135deg,#06b6d4,#0891b2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Sparkles size={15} color="white" />
            </div>
            <div className="chat-ai">
              <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                {[0,1,2].map(i => (
                  <div key={i} style={{ width: 7, height: 7, background: '#7c3aed', borderRadius: '50%', animation: 'bounce 1s ease-in-out infinite', animationDelay: `${i * 0.2}s` }} />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{
        flexShrink: 0,
        display: 'flex',
        gap: 10,
        padding: '14px 16px',
        background: 'rgba(15,22,41,0.8)',
        backdropFilter: 'blur(20px)',
        border: '1px solid var(--border)',
        borderRadius: 14,
      }}>
        <textarea
          id="chat-input"
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Ask me anything about finances, wellness, or college life..."
          disabled={loading}
          rows={1}
          style={{
            flex: 1,
            background: 'none',
            border: 'none',
            outline: 'none',
            color: '#f1f5f9',
            fontSize: '0.9rem',
            fontFamily: 'Inter, sans-serif',
            resize: 'none',
            maxHeight: 120,
            lineHeight: 1.5,
          }}
        />
        <button id="chat-send" onClick={() => send()} disabled={loading || !input.trim()}
          style={{
            width: 42, height: 42,
            background: input.trim() ? 'linear-gradient(135deg,#7c3aed,#5b21b6)' : 'rgba(255,255,255,0.06)',
            border: 'none', borderRadius: 10, cursor: input.trim() ? 'pointer' : 'default',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
            transition: 'all 0.2s',
          }}>
          <Send size={18} color={input.trim() ? 'white' : '#475569'} />
        </button>
      </div>

      <style>{`
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-5px); }
        }
      `}</style>
    </div>
  )
}
