import { createRouter, createWebHashHistory } from 'vue-router'
import { api } from '../services/http.js'
import LoginView from '../views/LoginView.vue'
import RegisterView from '../views/RegisterView.vue'
import DashboardView from '../views/DashboardView.vue'
import BoardView from '../views/BoardView.vue'
import PomodoroView from '../views/PomodoroView.vue'

const routes = [
  { path: '/', redirect: '/dashboard' },
  { path: '/login', component: LoginView, meta: { public: true } },
  { path: '/register', component: RegisterView, meta: { public: true } },
  { path: '/dashboard', component: DashboardView },
  { path: '/board/:id', component: BoardView },
  { path: '/pomodoro', component: PomodoroView },
]

export const router = createRouter({
  history: createWebHashHistory(),
  routes,
})

router.beforeEach((to) => {
  if (!to.meta.public && !api.isLoggedIn()) return '/login'
  if (to.meta.public && api.isLoggedIn() && (to.path === '/login' || to.path === '/register')) return '/dashboard'
})
