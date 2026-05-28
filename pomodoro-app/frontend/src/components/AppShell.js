// AppShell.js
const { ref, onMounted } = Vue;
const { useRouter, useRoute } = VueRouter;
import { api } from '../services/http.js';

export default {
  name: 'AppShell',
  template: `
    <div id="shell">
      <nav class="sidebar glass" v-if="isLoggedIn">
        <div class="sidebar-brand">
          <span class="logo-icon">🍅</span>
          <span class="brand-text">Pomodoro<b>Flow</b></span>
        </div>
        <ul class="nav-links">
          <li><router-link to="/dashboard" class="nav-link"><span class="nav-icon">🏠</span> Dashboard</router-link></li>
          <li><router-link to="/pomodoro" class="nav-link"><span class="nav-icon">⏱</span> Timer</router-link></li>
        </ul>
        <div class="sidebar-footer">
          <span class="user-name">{{ username }}</span>
          <button class="btn btn-ghost btn-sm" @click="logout">Sair</button>
        </div>
      </nav>
      <main class="main-content" :class="{ 'no-sidebar': !isLoggedIn }">
        <router-view />
      </main>
    </div>
  `,
  setup() {
    const router = useRouter();
    const username = ref('');

    const isLoggedIn = api.isLoggedIn();

    onMounted(async () => {
      if (isLoggedIn) {
        try {
          const user = await api.get('/auth/me');
          username.value = user.username;
        } catch {}
      }
    });

    function logout() {
      api.logout();
      router.push('/login');
    }

    return { isLoggedIn, username, logout };
  },
};
