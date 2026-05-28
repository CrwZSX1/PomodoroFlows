import { onBeforeUnmount, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useTimerStore } from '../stores/timer.js'
import { useSound } from './useSound.js'

export function usePomodoro() {
  const store = useTimerStore()
  const router = useRouter()
  const { playChime } = useSound()
  let worker = null

  function initWorker() {
    if (worker) worker.terminate()
    worker = new Worker('/src/workers/pomodoro.worker.js')
    worker.onmessage = async ({ data }) => {
      if (data.type === 'TICK') {
        store.remaining = data.remaining
        try {
          localStorage.setItem('pomo_state', JSON.stringify({ mode: store.mode, remaining: data.remaining }))
        } catch { /* */ }
      } else if (data.type === 'DONE') {
        store.running = false
        playChime(store.mode === 'work' ? 'done' : 'break')
        await onTimerDone()
      } else if (data.type === 'PAUSED' || data.type === 'RESET' || data.type === 'SET') {
        store.remaining = data.remaining
      }
    }
  }

  async function onTimerDone() {
    await store.onSessionComplete()

    if (Notification.permission === 'granted') {
      const msg = store.mode === 'work'
        ? 'Sessão concluída! Faz uma pausa. 🎉'
        : 'Pausa terminada! Hora de focar. 💪'
      new Notification('🍅 PomodoroFlow', { body: msg })
    }

    if (store.mode === 'work') {
      switchMode(store.sessionsToday % 4 === 0 ? 'long_break' : 'short_break')
    } else {
      switchMode('work')
    }

    await toggle()
  }

  async function toggle() {
    if (store.running) {
      worker.postMessage({ type: 'PAUSE' })
      store.running = false
    } else {
      if (!store.started && store.mode === 'work') {
        await store.startApiSession()
      }
      store.running = true
      store.started = true
      if (store.remaining === store.modes[store.mode].seconds) {
        worker.postMessage({ type: 'START', payload: { seconds: store.remaining } })
      } else {
        worker.postMessage({ type: 'RESUME' })
      }
    }
  }

  function reset() {
    store.running = false
    store.started = false
    store.currentSessionId = null
    store.remaining = store.modes[store.mode].seconds
    worker.postMessage({ type: 'SET', payload: { seconds: store.remaining } })
  }

  function switchMode(m) {
    store.running = false
    store.started = false
    store.currentSessionId = null
    store.mode = m
    store.remaining = store.modes[m].seconds
    if (worker) worker.postMessage({ type: 'SET', payload: { seconds: store.remaining } })
  }

  onMounted(async () => {
    initWorker()

    // Restore saved state
    try {
      const saved = JSON.parse(localStorage.getItem('pomo_state') || '{}')
      if (saved.mode && saved.remaining) {
        store.mode = saved.mode
        store.remaining = saved.remaining
        worker.postMessage({ type: 'SET', payload: { seconds: store.remaining } })
      }
    } catch { /* */ }

    if (Notification.permission === 'default') Notification.requestPermission()
    await store.loadSessionsToday()
  })

  onBeforeUnmount(() => {
    if (worker) worker.terminate()
  })

  return { toggle, reset, switchMode }
}
