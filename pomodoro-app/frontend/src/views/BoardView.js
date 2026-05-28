// BoardView.js — Kanban with HTML5 drag-and-drop, task modal, pomodoro link
const { ref, onMounted, computed } = Vue;
const { useRoute, useRouter } = VueRouter;
import { api } from '../services/http.js';

export default {
  name: 'BoardView',
  template: `
    <div class="board-page">
      <div class="board-header">
        <button class="btn btn-ghost btn-sm" @click="$router.push('/dashboard')">← Quadros</button>
        <h2 v-if="board" class="editable" @dblclick="renameBoard">{{ board.name }}</h2>
        <div class="header-actions" v-if="board">
          <button class="btn btn-ghost btn-sm" @click="addColumn">+ Coluna</button>
          <button class="btn btn-danger btn-sm" @click="deleteBoard">🗑 Apagar</button>
        </div>
      </div>

      <div v-if="loading" class="loading-center"><div class="spinner"></div></div>

      <div v-else-if="board" class="kanban-board">
        <div
          v-for="col in board.columns"
          :key="col.id"
          class="kanban-col glass"
          :class="{ 'drag-over': dragOverCol === col.id }"
          @dragover.prevent="dragOverCol = col.id"
          @dragleave="dragOverCol = null"
          @drop.prevent="onDrop(col.id)"
        >
          <div class="col-header">
            <span class="col-name">{{ col.name }}</span>
            <span class="col-count">{{ col.tasks.length }}</span>
            <button class="icon-btn" @click="deleteColumn(col)">✕</button>
          </div>

          <div class="task-list">
            <div
              v-for="task in col.tasks"
              :key="task.id"
              class="task-card"
              :class="'priority-' + task.priority"
              draggable="true"
              @dragstart="dragStart(task)"
              @dragend="dragOverCol = null"
              @click="openTask(task)"
            >
              <div class="task-title">{{ task.title }}</div>
              <div class="task-meta">
                <span class="priority-badge" :class="'p-' + task.priority">{{ priorityLabel(task.priority) }}</span>
                <span v-if="task.pomodoro_count" class="pomo-badge">🍅 {{ task.pomodoro_count }}</span>
                <span v-if="task.due_date" class="due-badge" :class="{ overdue: isOverdue(task.due_date) }">
                  📅 {{ formatDate(task.due_date) }}
                </span>
              </div>
              <div v-if="task.tags.length" class="task-tags">
                <span v-for="tg in task.tags" :key="tg.id" class="tag-chip" :style="{ background: tg.color + '33', color: tg.color }">{{ tg.name }}</span>
              </div>
            </div>
          </div>

          <button class="add-task-btn" @click="openNewTask(col.id)">+ Tarefa</button>
        </div>
      </div>

      <!-- Task Modal -->
      <div v-if="modal.open" class="modal-overlay" @click.self="closeModal">
        <div class="modal glass">
          <div class="modal-header">
            <h3>{{ modal.task ? 'Editar Tarefa' : 'Nova Tarefa' }}</h3>
            <button class="icon-btn" @click="closeModal">✕</button>
          </div>
          <div class="modal-body">
            <div class="field">
              <label>Título *</label>
              <input v-model="form.title" type="text" placeholder="O que precisas de fazer?" />
            </div>
            <div class="field">
              <label>Descrição</label>
              <textarea v-model="form.description" rows="3" placeholder="Detalhes opcionais…"></textarea>
            </div>
            <div class="field-row">
              <div class="field">
                <label>Prioridade</label>
                <select v-model="form.priority">
                  <option value="urgent">🔴 Urgente</option>
                  <option value="high">🟠 Alta</option>
                  <option value="medium">🟡 Média</option>
                  <option value="low">⚪ Baixa</option>
                </select>
              </div>
              <div class="field">
                <label>Data limite</label>
                <input v-model="form.due_date" type="date" />
              </div>
            </div>
            <div class="field">
              <label>Tags</label>
              <div class="tags-picker">
                <label v-for="tg in allTags" :key="tg.id" class="tag-toggle">
                  <input type="checkbox" :value="tg.id" v-model="form.tag_ids" />
                  <span class="tag-chip" :style="{ background: tg.color + '33', color: tg.color }">{{ tg.name }}</span>
                </label>
                <button class="btn btn-ghost btn-xs" @click="addTag">+ Tag</button>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button v-if="modal.task" class="btn btn-danger" @click="deleteTask(modal.task)">Apagar</button>
            <button v-if="modal.task" class="btn btn-ghost" @click="startPomodoro(modal.task)">🍅 Pomodoro</button>
            <button class="btn btn-primary" @click="saveTask" :disabled="!form.title.trim()">
              {{ modal.task ? 'Guardar' : 'Criar' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  setup() {
    const route = useRoute();
    const router = useRouter();
    const board = ref(null);
    const loading = ref(true);
    const allTags = ref([]);
    const dragging = ref(null);
    const dragOverCol = ref(null);

    const modal = ref({ open: false, task: null, colId: null });
    const form = ref({ title: '', description: '', priority: 'medium', due_date: '', tag_ids: [] });

    async function load() {
      loading.value = true;
      try {
        [board.value, allTags.value] = await Promise.all([
          api.get(`/boards/${route.params.id}`),
          api.get('/tags'),
        ]);
      } finally {
        loading.value = false;
      }
    }

    function openNewTask(colId) {
      modal.value = { open: true, task: null, colId };
      form.value = { title: '', description: '', priority: 'medium', due_date: '', tag_ids: [] };
    }

    function openTask(task) {
      modal.value = { open: true, task, colId: task.column_id };
      form.value = {
        title: task.title,
        description: task.description || '',
        priority: task.priority,
        due_date: task.due_date ? task.due_date.slice(0, 10) : '',
        tag_ids: task.tags.map(t => t.id),
      };
    }

    function closeModal() { modal.value.open = false; }

    async function saveTask() {
      const payload = {
        title: form.value.title,
        description: form.value.description || null,
        priority: form.value.priority,
        due_date: form.value.due_date ? new Date(form.value.due_date).toISOString() : null,
        tag_ids: form.value.tag_ids,
      };
      if (modal.value.task) {
        await api.put(`/tasks/${modal.value.task.id}`, payload);
      } else {
        await api.post(`/tasks/column/${modal.value.colId}`, payload);
      }
      closeModal();
      await load();
    }

    async function deleteTask(task) {
      if (!confirm('Apagar esta tarefa?')) return;
      await api.delete(`/tasks/${task.id}`);
      closeModal();
      await load();
    }

    function startPomodoro(task) {
      closeModal();
      router.push(`/pomodoro?task_id=${task.id}&task_title=${encodeURIComponent(task.title)}`);
    }

    // Drag and drop
    function dragStart(task) { dragging.value = task; }
    async function onDrop(colId) {
      if (!dragging.value || dragging.value.column_id === colId) {
        dragOverCol.value = null; return;
      }
      const col = board.value.columns.find(c => c.id === colId);
      await api.put(`/tasks/${dragging.value.id}/move`, { column_id: colId, position: col.tasks.length });
      dragging.value = null;
      dragOverCol.value = null;
      await load();
    }

    async function addColumn() {
      const name = prompt('Nome da coluna:');
      if (!name) return;
      const pos = board.value.columns.length;
      await api.post(`/boards/${board.value.id}/columns`, { name, position: pos });
      await load();
    }

    async function deleteColumn(col) {
      if (!confirm(`Apagar coluna "${col.name}" e todas as suas tarefas?`)) return;
      await api.delete(`/boards/${board.value.id}/columns/${col.id}`);
      await load();
    }

    async function renameBoard() {
      const name = prompt('Novo nome:', board.value.name);
      if (!name || name === board.value.name) return;
      await api.put(`/boards/${board.value.id}`, { name });
      await load();
    }

    async function deleteBoard() {
      if (!confirm('Apagar este quadro e todas as tarefas?')) return;
      await api.delete(`/boards/${board.value.id}`);
      router.push('/dashboard');
    }

    async function addTag() {
      const name = prompt('Nome da tag:');
      if (!name) return;
      const color = prompt('Cor (hex):', '#' + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0'));
      await api.post('/tags', { name, color: color || '#6b7280' });
      allTags.value = await api.get('/tags');
    }

    function priorityLabel(p) { return { urgent: 'Urgente', high: 'Alta', medium: 'Média', low: 'Baixa' }[p] || p; }
    function formatDate(d) { return d ? new Date(d).toLocaleDateString('pt-PT') : ''; }
    function isOverdue(d) { return d && new Date(d) < new Date(); }

    onMounted(load);
    return {
      board, loading, allTags, modal, form, dragOverCol,
      openNewTask, openTask, closeModal, saveTask, deleteTask, startPomodoro,
      dragStart, onDrop, addColumn, deleteColumn, renameBoard, deleteBoard, addTag,
      priorityLabel, formatDate, isOverdue,
    };
  },
};
