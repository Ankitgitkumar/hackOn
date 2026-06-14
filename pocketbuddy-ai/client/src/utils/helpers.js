export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount || 0)
}

export const formatDate = (date) => {
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export const formatRelativeDate = (date) => {
  const now = new Date()
  const d = new Date(date)
  const diff = Math.floor((now - d) / (1000 * 60 * 60 * 24))
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Yesterday'
  if (diff < 7) return `${diff} days ago`
  return formatDate(date)
}

export const getCategoryColor = (category) => {
  const colors = {
    Food: '#f59e0b',
    Travel: '#06b6d4',
    Entertainment: '#8b5cf6',
    Education: '#10b981',
    Shopping: '#f43f5e',
    Health: '#34d399',
    Other: '#94a3b8',
  }
  return colors[category] || '#94a3b8'
}

export const getCategoryIcon = (category) => {
  const icons = {
    Food: '🍔',
    Travel: '🚗',
    Entertainment: '🎬',
    Education: '📚',
    Shopping: '🛍️',
    Health: '💊',
    Other: '📦',
  }
  return icons[category] || '📦'
}

export const getMoodLabel = (mood) => {
  const labels = { 1: 'Very Bad', 2: 'Bad', 3: 'Neutral', 4: 'Good', 5: 'Excellent' }
  return labels[mood] || 'Neutral'
}

export const getMoodEmoji = (mood) => {
  const emojis = { 1: '😞', 2: '😕', 3: '😐', 4: '😊', 5: '😄' }
  return emojis[mood] || '😐'
}

export const getStressLabel = (stress) => {
  if (stress <= 3) return 'Low'
  if (stress <= 6) return 'Moderate'
  if (stress <= 8) return 'High'
  return 'Extreme'
}

export const getRiskColor = (risk) => {
  if (risk === 'Low') return '#34d399'
  if (risk === 'Moderate') return '#fbbf24'
  return '#fb7185'
}

export const getCurrentMonth = () => {
  const now = new Date()
  return { month: now.getMonth() + 1, year: now.getFullYear() }
}
