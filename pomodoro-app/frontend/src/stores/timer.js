import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { api } from '../services/http.js'

const MODES = {
  work:        { label: 'Foco',        seconds: 25 * 60, color: '#ef4444' },
  short_break: { label: 'Pausa Curta', seconds:  5 * 60, color: '#10b981' },
  long_break:  { label: 'Pausa Longa', seconds: 15 * 60, color: '#6366f1' },
}

export const useTimerStore = defineStore('timer', () => {
  const mode = ref('work')
  const remaining = ref(MODES.work.seconds)
  const running = ref(false)
  const started = ref(false)   // true once toggle() has been called at least once per cycle
  const sessionsToday = ref(0)
  const currentSessionId = ref(null)
  const taskId = ref(null)
  const taskTitle = ref('')
  const customWork = ref(25)
  const customShort = ref(5)

  const modes = ref({ ...MODES })

  const display = computed(() => {
    const m = Math.floor(remaining.value / 60).toString().padStart(2, '0')
    const s = (remaining.value % 60).toString().padStart(2, '0')
    return `${m}:${s}`
  })

  const dashOffset = computed(() => {
    const total = modes.value[mode.value].seconds
    return 552.9 * (1 - remaining.value / total)
  })

  const progress = computed(() => {
    const total = modes.value[mode.value].seconds
    return (remaining.value / total) * 100
  })

  function setTask(id, title) {
    taskId.value = id
    taskTitle.value = title
  }

  function clearTask() {
    taskId.value = null
    taskTitle.value = ''
  }

  function updateDurations() {
    modes.value.work.seconds = customWork.value * 60
    modes.value.short_break.seconds = customShort.value * 60
  }

  async function onSessionComplete() {
    if (currentSessionId.value) {
      try {
        await api.put(`/pomodoro/sessions/${currentSessionId.value}/complete`, { completed: true })
        currentSessionId.value = null
        if (mode.value === 'work') sessionsToday.value++
      } catch { /* */ }
    }
  }

  async function startApiSession() {
    try {
      const s = await api.post('/pomodoro/sessions', {
        task_id: taskId.value || null,
        session_type: mode.value,
        duration_seconds: modes.value[mode.value].seconds,
      })
      currentSessionId.value = s.id
    } catch { /* */ }
  }

  async function loadSessionsToday() {
    try {
      const sessions = await api.get('/pomodoro/sessions?limit=100')
      const today = new Date().toDateString()
      sessionsToday.value = sessions.filter(
        s => s.completed && s.session_type === 'work' && new Date(s.started_at).toDateString() === today
      ).length
    } catch { /* */ }
  }

  return {
    mode, remaining, running, started, sessionsToday, currentSessionId,
    taskId, taskTitle, customWork, customShort, modes,
    display, dashOffset, progress,
    setTask, clearTask, updateDurations,
    onSessionComplete, startApiSession, loadSessionsToday,
  }
})
