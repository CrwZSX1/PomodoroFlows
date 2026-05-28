<template>
  <div class="pomodoro-page">
    <div class="pomo-container glass">
      <!-- Mode tabs -->
      <div class="pomo-tabs">
        <button v-for="(m, key) in timerStore.modes" :key="key" class="pomo-tab" :class="{ active: timerStore.mode === key }" @click="switchMode(key)">
          {{ m.label }}
        </button>
      </div>

      <!-- Task context -->
      <div class="pomo-task" v-if="timerStore.taskTitle">
        <span class="pomo-task-label">📋 {{ timerStore.taskTitle }}</span>
        <button class="icon-btn" @click="timerStore.clearTask()">✕</button>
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
            :stroke="timerStore.modes[timerStore.mode].color"
            stroke-width="10"
            stroke-linecap="round"
            stroke-dasharray="552.9"
            :stroke-dashoffset="timerStore.dashOffset"
            transform="rotate(-90 100 100)"
            style="transition: stroke-dashoffset 1s linear"
          />
        </svg>
        <div class="timer-display">
          <div class="timer-time">{{ timerStore.display }}</div>
          <div class="timer-mode">{{ timerStore.modes[timerStore.mode].label }}</div>
        </div>
      </div>

      <!-- Controls -->
      <div class="pomo-controls">
        <button class="btn btn-ghost pomo-btn-skip" @click="reset" title="Reiniciar (R)">↺</button>
        <button class="btn btn-primary pomo-btn-main" @click="toggle">
          {{ timerStore.running ? '⏸ Pausar' : (timerStore.started ? '▶ Continuar' : '▶ Iniciar') }}
        </button>
        <button class="btn btn-ghost pomo-btn-skip" @click="reset" title="Saltar (S)">⏭</button>
      </div>

      <p class="pomo-hotkeys-hint">Espaço para iniciar/pausar · R para reiniciar</p>

      <!-- Session counter -->
      <div class="pomo-sessions">
        <span v-for="i in 4" :key="i" class="pomo-dot" :class="{ filled: timerStore.sessionsToday >= i }">🍅</span>
        <span class="pomo-sessions-label">{{ timerStore.sessionsToday }} hoje</span>
      </div>

      <!-- Settings -->
      <div class="pomo-settings">
        <div class="field-inline">
          <label>Foco (min)</label>
          <input type="number" v-model.number="timerStore.customWork" min="1" max="90" @change="updateDurations" />
        </div>
        <div class="field-inline">
          <label>Pausa curta (min)</label>
          <input type="number" v-model.number="timerStore.customShort" min="1" max="30" @change="updateDurations" />
        </div>
      </div>
    </div>

    <!-- Task picker modal -->
    <transition name="modal">
      <div v-if="showTaskPicker" class="modal-overlay" @click.self="showTaskPicker = false">
        <div class="modal glass modal-sm">
          <div class="modal-header">
            <h3>Escolher tarefa</h3>
            <button class="icon-btn" @click="showTaskPicker = false">✕</button>
          </div>
          <div class="modal-body">
            <div v-if="allBoards.length === 0" class="empty-hint">Nenhuma tarefa disponível.</div>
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
    </transition>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useTimerStore } from '../stores/timer.js'
import { usePomodoro } from '../composables/usePomodoro.js'
import { useHotkeys } from '../composables/useHotkeys.js'
import { api } from '../services/http.js'

const route = useRoute()
const timerStore = useTimerStore()
const { toggle, reset, switchMode } = usePomodoro()

const showTaskPicker = ref(false)
const allBoards = ref([])

function updateDurations() {
  timerStore.updateDurations()
  if (!timerStore.running) {
    timerStore.remaining = timerStore.modes[timerStore.mode].seconds
  }
}

function selectTask(t) {
  timerStore.setTask(t.id, t.title)
  showTaskPicker.value = false
}

async function loadBoards() {
  const bs = await api.get('/boards')
  allBoards.value = await Promise.all(bs.map(b => api.get(`/boards/${b.id}`)))
}

useHotkeys({
  ' ': toggle,
  'r': reset,
  'R': reset,
  'Escape': () => { showTaskPicker.value = false },
})

onMounted(async () => {
  if (route.query.task_id) {
    timerStore.setTask(parseInt(route.query.task_id), route.query.task_title || `Tarefa #${route.query.task_id}`)
  }
  await loadBoards()
})
</script>
