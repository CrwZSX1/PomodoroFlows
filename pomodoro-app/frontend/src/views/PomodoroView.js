// PomodoroView.js — timer using Web Worker, persists to API
const { ref, onMounted, onBeforeUnmount, computed } = Vue;
const { useRoute } = VueRouter;
import { api } from '../services/http.js';

const MODES = {
  work:        { label: 'Foco',          seconds: 25 * 60, color: '#ef4444' },
  short_break: { label: 'Pausa Curta',   seconds:  5 * 60, color: '#10b981' },
  long_break:  { label: 'Pausa Longa',   seconds: 15 * 60, color: '#6366f1' },
};

export default {
  name: 'PomodoroView',
  template: `
    <div class="pomodoro-page">
      <div class="pomo-container glass">
        <!-- Mode tabs -->
        <div class="pomo-tabs">
          <button v-for="(m, key) in modes" :key="key" class="pomo-tab" :class="{ active: mode === key }" @click="switchMode(key)">
            {{ m.label }}
          </button>
        </div>

        <!-- Task context -->
        <div class="pomo-task" v-if="taskTitle">
          <span class="pomo-task-label">📋 {{ taskTitle }}</span>
          <button class="icon-btn" @click="clearTask">✕</button>
        </div>
        <div class="pomo-task-empty" v-else>
          <button class="btn btn-ghost btn-sm" @click="showTaskPicker = true">📋 Associar tarefa</button>
        </div>

        <!-- Timer ring -->
        <div class="timer-ring-wrap">
          <svg viewBox="0 0 200 200" class="timer-ring">
            <circle cx="100" cy="100" r="88" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="10" />
            <circle
              cx="100" cy="100" r="88"
              fill="none"
              :stroke="modes[mode].color"
              stroke-width="10"
              stroke-linecap="round"
              stroke-dasharray="552.9"
              :stroke-dashoffset="dashOffset"
              transform="rotate(-90 100 100)"
              style="transition: stroke-dashoffset 1s linear"
            />
          </svg>
          <div class="timer-display">
            <div class="timer-time">{{ display }}</div>
            <div class="timer-mode">{{ modes[mode].label }}</div>
          </div>
        </div>

        <!-- Controls -->
        <div class="pomo-controls">
          <button class="btn btn-ghost pomo-btn-skip" @click="reset" title="Reiniciar">↺</button>
          <button class="btn btn-primary pomo-btn-main" @click="toggle">
            {{ running ? '⏸ Pausar' : (remaining < modes[mode].seconds ? '▶ Continuar' : '▶ Iniciar') }}
          </button>
          <button class="btn btn-ghost pomo-btn-skip" @click="skip" title="Saltar">⏭</button>
        </div>

        <!-- Session counter -->
        <div class="pomo-sessions">
          <span v-for="i in 4" :key="i" class="pomo-dot" :class="{ filled: sessionsToday >= i }">🍅</span>
          <span class="pomo-sessions-label">{{ sessionsToday }} hoje</span>
        </div>

        <!-- Settings -->
        <div class="pomo-settings">
          <div class="field-inline">
            <label>Foco (min)</label>
            <input type="number" v-model.number="customWork" min="1" max="90" @change="updateDurations" />
          </div>
          <div class="field-inline">
            <label>Pausa curta (min)</label>
            <input type="number" v-model.number="customShort" min="1" max="30" @change="updateDurations" />
          </div>
        </div>
      </div>

      <!-- Task picker modal -->
      <div v-if="showTaskPicker" class="modal-overlay" @click.self="showTaskPicker = false">
        <div class="modal glass modal-sm">
          <div class="modal-header">
            <h3>Escolher tarefa</h3>
            <button class="icon-btn" @click="showTaskPicker = false">✕</button>
          </div>
          <div class="modal-body">
            <div v-for="b in allBoards" :key="b.id" class="picker-board">
              <div class="picker-board-name">{{ b.name }}</div>
              <div v-for="col in b.columns" :key="col.id">
                <button
                  v-for="t in col.tasks"
                  :key="t.id"
                  class="picker-task"
                  @click="selectTask(t)"
                >
                  <span class="picker-task-col">{{ col.name }}</span>
                  {{ t.title }}
                  <span v-if="t.pomodoro_count" class="pomo-badge">🍅{{ t.pomodoro_count }}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  setup() {
    const route = useRoute();

    const modes = ref({
      work:        { label: 'Foco',        seconds: 25 * 60, color: '#ef4444' },
      short_break: { label: 'Pausa Curta', seconds:  5 * 60, color: '#10b981' },
      long_break:  { label: 'Pausa Longa', seconds: 15 * 60, color: '#6366f1' },
    });

    const mode = ref('work');
    const remaining = ref(modes.value.work.seconds);
    const running = ref(false);
    const sessionsToday = ref(0);
    const currentSessionId = ref(null);
    const taskId = ref(null);
    const taskTitle = ref('');
    const showTaskPicker = ref(false);
    const allBoards = ref([]);
    const customWork = ref(25);
    const customShort = ref(5);

    let worker = null;

    const display = computed(() => {
      const m = Math.floor(remaining.value / 60).toString().padStart(2, '0');
      const s = (remaining.value % 60).toString().padStart(2, '0');
      return `${m}:${s}`;
    });

    const dashOffset = computed(() => {
      const total = modes.value[mode.value].seconds;
      const ratio = remaining.value / total;
      return 552.9 * (1 - ratio);
    });

    function initWorker() {
      if (worker) worker.terminate();
      worker = new Worker('/src/workers/pomodoro.worker.js');
      worker.onmessage = async ({ data }) => {
        if (data.type === 'TICK') {
          remaining.value = data.remaining;
          // persist state
          try {
            localStorage.setItem('pomo_state', JSON.stringify({ mode: mode.value, remaining: data.remaining }));
          } catch {}
        } else if (data.type === 'DONE') {
          running.value = false;
          await onTimerDone();
        } else if (data.type === 'PAUSED' || data.type === 'RESET' || data.type === 'SET') {
          remaining.value = data.remaining;
        }
      };
    }

    async function onTimerDone() {
      // Complete session in API
      if (currentSessionId.value) {
        try {
          await api.put(`/pomodoro/sessions/${currentSessionId.value}/complete`, { completed: true });
          currentSessionId.value = null;
          if (mode.value === 'work') sessionsToday.value++;
        } catch {}
      }
      // Notification
      if (Notification.permission === 'granted') {
        const msg = mode.value === 'work' ? 'Sessão concluída! Faz uma pausa.' : 'Pausa terminada! Hora de focar.';
        new Notification('🍅 PomodoroFlow', { body: msg });
      }
      // Auto advance
      if (mode.value === 'work') {
        switchMode(sessionsToday.value % 4 === 0 ? 'long_break' : 'short_break');
      } else {
        switchMode('work');
      }
    }

    async function toggle() {
      if (running.value) {
        worker.postMessage({ type: 'PAUSE' });
        running.value = false;
      } else {
        // Start new session in API if beginning fresh work session
        if (remaining.value === modes.value[mode.value].seconds && mode.value === 'work') {
          try {
            const s = await api.post('/pomodoro/sessions', {
              task_id: taskId.value || null,
              session_type: mode.value,
              duration_seconds: modes.value[mode.value].seconds,
            });
            currentSessionId.value = s.id;
          } catch {}
        }
        running.value = true;
        if (remaining.value === modes.value[mode.value].seconds) {
          worker.postMessage({ type: 'START', payload: { seconds: remaining.value } });
        } else {
          worker.postMessage({ type: 'RESUME' });
        }
      }
    }

    function reset() {
      running.value = false;
      currentSessionId.value = null;
      remaining.value = modes.value[mode.value].seconds;
      worker.postMessage({ type: 'SET', payload: { seconds: modes.value[mode.value].seconds } });
    }

    function skip() { reset(); }

    function switchMode(m) {
      reset();
      mode.value = m;
      remaining.value = modes.value[m].seconds;
      worker.postMessage({ type: 'SET', payload: { seconds: remaining.value } });
    }

    function updateDurations() {
      modes.value.work.seconds = customWork.value * 60;
      modes.value.short_break.seconds = customShort.value * 60;
      if (!running.value) {
        remaining.value = modes.value[mode.value].seconds;
        worker.postMessage({ type: 'SET', payload: { seconds: remaining.value } });
      }
    }

    function selectTask(t) {
      taskId.value = t.id;
      taskTitle.value = t.title;
      showTaskPicker.value = false;
    }

    function clearTask() { taskId.value = null; taskTitle.value = ''; }

    async function loadBoards() {
      const bs = await api.get('/boards');
      allBoards.value = await Promise.all(bs.map(b => api.get(`/boards/${b.id}`)));
    }

    onMounted(async () => {
      initWorker();

      // Restore state from localStorage
      try {
        const saved = JSON.parse(localStorage.getItem('pomo_state') || '{}');
        if (saved.mode && saved.remaining) {
          mode.value = saved.mode;
          remaining.value = saved.remaining;
          worker.postMessage({ type: 'SET', payload: { seconds: remaining.value } });
        }
      } catch {}

      // Pre-fill task from query params
      if (route.query.task_id) {
        taskId.value = parseInt(route.query.task_id);
        taskTitle.value = route.query.task_title || `Tarefa #${taskId.value}`;
      }

      // Request notifications
      if (Notification.permission === 'default') {
        Notification.requestPermission();
      }

      await loadBoards();

      // Count today's sessions
      try {
        const sessions = await api.get('/pomodoro/sessions?limit=100');
        const today = new Date().toDateString();
        sessionsToday.value = sessions.filter(s =>
          s.completed && s.session_type === 'work' && new Date(s.started_at).toDateString() === today
        ).length;
      } catch {}
    });

    onBeforeUnmount(() => {
      if (worker) worker.terminate();
    });

    return {
      modes, mode, remaining, running, display, dashOffset, sessionsToday,
      taskId, taskTitle, showTaskPicker, allBoards, customWork, customShort,
      toggle, reset, skip, switchMode, updateDurations, selectTask, clearTask,
    };
  },
};
