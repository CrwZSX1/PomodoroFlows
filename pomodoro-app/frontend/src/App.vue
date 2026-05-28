<template>
  <div id="shell" :data-theme="theme">
    <nav class="sidebar glass" v-if="authStore.isLoggedIn">
      <div class="sidebar-brand">
        <span class="logo-icon">🍅</span>
        <span class="brand-text">Pomodoro<b>Flow</b></span>
      </div>
      <ul class="nav-links">
        <li>
          <router-link to="/dashboard" class="nav-link">
            <span class="nav-icon">🏠</span>
            <span>Dashboard</span>
          </router-link>
        </li>
        <li>
          <router-link to="/pomodoro" class="nav-link">
            <span class="nav-icon">⏱</span>
            <span>Timer</span>
          </router-link>
        </li>
      </ul>
      <div class="sidebar-footer">
        <span class="user-name">{{ authStore.user?.username }}</span>
        <div class="footer-actions">
          <button class="icon-btn theme-toggle" @click="toggleTheme" :title="theme === 'dark' ? 'Modo claro' : 'Modo escuro'">
            {{ theme === 'dark' ? '☀️' : '🌙' }}
          </button>
          <button class="btn btn-ghost btn-sm" @click="logout">Sair</button>
        </div>
      </div>
    </nav>
    <main class="main-content" :class="{ 'no-sidebar': !authStore.isLoggedIn }">
      <router-view v-slot="{ Component }">
        <transition name="page" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from './stores/auth.js'

const router = useRouter()
const authStore = useAuthStore()

const theme = ref(localStorage.getItem('theme') || 'dark')

function toggleTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
  localStorage.setItem('theme', theme.value)
}

function logout() {
  authStore.logout()
  router.push('/login')
}

onMounted(async () => {
  if (authStore.isLoggedIn) await authStore.fetchUser()
})
</script>
