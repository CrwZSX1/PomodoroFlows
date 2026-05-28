import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '../services/http.js'

export const useBoardStore = defineStore('board', () => {
  const boards = ref([])
  const currentBoard = ref(null)
  const allTags = ref([])
  const loading = ref(false)

  async function fetchBoards() {
    boards.value = await api.get('/boards')
  }

  async function fetchBoard(id) {
    loading.value = true
    try {
      [currentBoard.value, allTags.value] = await Promise.all([
        api.get(`/boards/${id}`),
        api.get('/tags'),
      ])
    } finally {
      loading.value = false
    }
  }

  async function createBoard(name) {
    const b = await api.post('/boards', { name })
    await fetchBoards()
    return b
  }

  async function deleteBoard(id) {
    await api.delete(`/boards/${id}`)
    currentBoard.value = null
    await fetchBoards()
  }

  return { boards, currentBoard, allTags, loading, fetchBoards, fetchBoard, createBoard, deleteBoard }
})
