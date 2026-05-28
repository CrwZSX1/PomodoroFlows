<template>
  <div class="heatmap-wrap">
    <div class="heatmap-months">
      <span v-for="m in monthLabels" :key="m.label + m.col" :style="{ gridColumn: m.col }">{{ m.label }}</span>
    </div>
    <div class="heatmap-grid">
      <div class="heatmap-days">
        <span>Seg</span><span></span><span>Qua</span><span></span><span>Sex</span><span></span><span></span>
      </div>
      <div class="heatmap-weeks">
        <div v-for="(week, wi) in weeks" :key="wi" class="heatmap-week">
          <div
            v-for="(day, di) in week"
            :key="di"
            class="heatmap-cell"
            :class="day ? `level-${day.level}` : 'empty'"
            :title="day ? `${day.date}: ${day.count} sessão${day.count !== 1 ? 'ões' : ''}` : ''"
          />
        </div>
      </div>
    </div>
    <div class="heatmap-legend">
      <span class="legend-label">Menos</span>
      <div class="legend-cell level-0" />
      <div class="legend-cell level-1" />
      <div class="legend-cell level-2" />
      <div class="legend-cell level-3" />
      <div class="legend-cell level-4" />
      <span class="legend-label">Mais</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  data: { type: Object, default: () => ({}) },
  maxCount: { type: Number, default: 0 },
  days: { type: Number, default: 365 },
})

function getLevel(count) {
  if (!count) return 0
  if (props.maxCount === 0) return 0
  const ratio = count / props.maxCount
  if (ratio <= 0.25) return 1
  if (ratio <= 0.50) return 2
  if (ratio <= 0.75) return 3
  return 4
}

const weeks = computed(() => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // Start from Sunday of the week that was ~(days) ago
  const start = new Date(today)
  start.setDate(start.getDate() - props.days)
  // Roll back to Sunday
  start.setDate(start.getDate() - start.getDay())

  const result = []
  let cur = new Date(start)

  while (cur <= today) {
    const week = []
    for (let d = 0; d < 7; d++) {
      const dateStr = cur.toISOString().slice(0, 10)
      const isFuture = cur > today
      if (isFuture) {
        week.push(null)
      } else {
        const count = props.data[dateStr] || 0
        week.push({ date: dateStr, count, level: getLevel(count) })
      }
      cur.setDate(cur.getDate() + 1)
    }
    result.push(week)
  }
  return result
})

const monthLabels = computed(() => {
  const labels = []
  let lastMonth = -1
  weeks.value.forEach((week, wi) => {
    const firstDay = week.find(d => d !== null)
    if (!firstDay) return
    const month = new Date(firstDay.date).getMonth()
    if (month !== lastMonth) {
      labels.push({
        label: new Date(firstDay.date).toLocaleDateString('pt-PT', { month: 'short' }),
        col: wi + 2,
      })
      lastMonth = month
    }
  })
  return labels
})
</script>
