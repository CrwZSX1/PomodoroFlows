import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '../services/http.js'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  // ref instead of computed — localStorage is not reactive
  const isLoggedIn = ref(api.isLoggedIn())

  async function fetchUser() {
    try {
      user.value = await api.get('/auth/me')
      isLoggedIn.value = true
    } catch {
      user.value = null
      isLoggedIn.value = false
    }
  }

  function logout() {
    api.logout()
    user.value = null
    isLoggedIn.value = false
  }

  return { user, isLoggedIn, fetchUser, logout }
})
