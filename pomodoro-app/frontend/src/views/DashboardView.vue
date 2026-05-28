<template>
  <div class="dashboard">
    <div class="page-header">
      <h2>Dashboard de Produtividade</h2>
      <div class="header-actions">
        <select v-model="days" @change="load" class="input-sm">
          <option value="7">7 dias</option>
          <option value="14">14 dias</option>
          <option value="30">30 dias</option>
        </select>
        <button class="btn btn-ghost btn-sm" @click="exportCSV">⬇ Exportar CSV</button>
      </div>
    </div>

    <div v-if="loading" class="loading-center">
      <div class="spinner"></div>
    </div>

    <template v-else-if="stats">
      <!-- Metric cards -->
      <div class="metrics-grid">
        <div class="metric-card glass">
          <div class="metric-icon">🍅</div>
          <div class="metric-body">
            <div class="metric-value">{{ stats.completed_sessions }}</div>
            <div class="metric-label">Sessões concluídas</div>
          </div>
        </div>
        <div class="metric-card glass">
          <div class="metric-icon">⏱</div>
          <div class="metric-body">
            <div class="metric-value">{{ formatHours(stats.total_work_seconds) }}</div>
            <div class="metric-label">Horas de foco</div>
          </div>
        </div>
        <div class="metric-card glass">
          <div class="metric-icon">🎯</div>
          <div class="metric-body">
            <div class="metric-value">{{ stats.completion_rate }}%</div>
            <div class="metric-label">Taxa de conclusão</div>
          </div>
        </div>
        <div class="metric-card glass" :class="{ 'metric-highlight': stats.current_streak > 0 }">
          <div class="metric-icon">🔥</div>
          <div class="metric-body">
            <div class="metric-value">{{ stats.current_streak }}</div>
            <div class="metric-label">Dias consecutivos</div>
          </div>
        </div>
      </div>

      <!-- Activity Heatmap -->
      <div class="chart-card glass">
        <div class="chart-header">
          <h3>Actividade anual</h3>
          <span class="chart-sub">{{ heatmapTotal }} sessões no último ano</span>
        </div>
        <HeatmapCalendar :data="heatmapData.data" :max-count="heatmapData.max_count" />
      </div>

      <!-- Bar chart -->
      <div class="chart-card glass">
        <h3>Sessões por dia</h3>
        <div class="bar-chart" v-if="stats.sessions_by_day.length">
          <div class="bars">
            <div
              v-for="item in chartData"
              :key="item.date"
              class="bar-col"
              :title="item.date + ': ' + item.count + ' sessões'"
            >
              <div class="bar-fill" :style="{ height: barHeight(item.count) + '%' }"></div>
              <span class="bar-label">{{ item.label }}</span>
            </div>
          </div>
        </div>
        <p v-else class="empty-hint">Sem dados para o período selecionado. Inicia um Pomodoro!</p>
      </div>

      <!-- Top tasks -->
      <div class="top-tasks glass" v-if="stats.tasks_with_most_pomodoros.length">
        <h3>Tarefas com mais Pomodoros</h3>
        <div class="task-row" v-for="t in stats.tasks_with_most_pomodoros" :key="t.task_id">
          <span class="task-name">{{ t.title }}</span>
          <div class="task-bar-wrap">
            <div class="task-bar" :style="{ width: (t.count / maxTaskCount * 100) + '%' }"></div>
          </div>
          <span class="task-count">{{ t.count }} 🍅</span>
        </div>
      </div>

      <!-- Boards quick access -->
      <div class="boards-section">
        <div class="section-header">
          <h3>Os meus Quadros</h3>
          <button class="btn btn-primary btn-sm" @click="createBoard">+ Novo Quadro</button>
        </div>
        <div v-if="boards.length" class="boards-grid">
          <router-link
            v-for="b in boards"
            :key="b.id"
            :to="'/board/' + b.id"
            class="board-thumb glass"
          >
            <div class="board-thumb-name">{{ b.name }}</div>
            <div class="board-thumb-meta">{{ b.task_count }} tarefas</div>
          </router-link>
        </div>
        <p v-else class="empty-hint">Nenhum quadro criado ainda.</p>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '../services/http.js'
import HeatmapCalendar from '../components/HeatmapCalendar.vue'

const router = useRouter()
const stats = ref(null)
const boards = ref([])
const heatmapData = ref({ data: {}, max_count: 0 })
const loading = ref(true)
const days = ref(14)

async function load() {
  loading.value = true
  try {
    [stats.value, boards.value, heatmapData.value] = await Promise.all([
      api.get(`/pomodoro/dashboard?days=${days.value}`),
      api.get('/boards'),
      api.get('/pomodoro/heatmap?days=365'),
    ])
  } finally {
    loading.value = false
  }
}

const chartData = computed(() => {
  if (!stats.value) return []
  return stats.value.sessions_by_day.slice(-14).map(d => ({ ...d, label: d.date.slice(5) }))
})

const heatmapTotal = computed(() =>
  Object.values(heatmapData.value.data || {}).reduce((a, b) => a + b, 0)
)

const maxCount = computed(() => Math.max(1, ...chartData.value.map(d => d.count)))
const maxTaskCount = computed(() =>
  Math.max(1, ...(stats.value?.tasks_with_most_pomodoros || []).map(t => t.count))
)

function barHeight(count) { return Math.max(4, (count / maxCount.value) * 100) }
function formatHours(secs) { return (secs / 3600).toFixed(1) + 'h' }

async function createBoard() {
  const name = prompt('Nome do quadro:')
  if (!name) return
  const b = await api.post('/boards', { name })
  router.push(`/board/${b.id}`)
}

async function exportCSV() { await api.downloadCSV(days.value) }

onMounted(load)
</script>
