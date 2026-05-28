// RegisterView.js
const { ref } = Vue;
const { useRouter } = VueRouter;
import { api } from '../services/http.js';

export default {
  name: 'RegisterView',
  template: `
    <div class="auth-page">
      <div class="auth-card glass">
        <div class="auth-logo">
          <span class="logo-icon">🍅</span>
          <h1>Pomodoro<span class="accent">Flow</span></h1>
        </div>
        <p class="auth-subtitle">Cria a tua conta gratuita</p>
        <form @submit.prevent="submit" class="auth-form">
          <div class="field">
            <label>Utilizador</label>
            <input v-model="username" type="text" placeholder="nome_utilizador" required />
          </div>
          <div class="field">
            <label>Email</label>
            <input v-model="email" type="email" placeholder="email@exemplo.com" required />
          </div>
          <div class="field">
            <label>Palavra-passe</label>
            <input v-model="password" type="password" placeholder="mínimo 6 caracteres" required />
          </div>
          <p v-if="error" class="error-msg">{{ error }}</p>
          <button type="submit" class="btn btn-primary btn-full" :disabled="loading">
            {{ loading ? 'A criar conta…' : 'Criar conta' }}
          </button>
        </form>
        <p class="auth-link">Já tens conta? <router-link to="/login">Entrar</router-link></p>
      </div>
    </div>
  `,
  setup() {
    const router = useRouter();
    const username = ref('');
    const email = ref('');
    const password = ref('');
    const error = ref('');
    const loading = ref(false);

    async function submit() {
      error.value = '';
      loading.value = true;
      try {
        await api.post('/auth/register', { username: username.value, email: email.value, password: password.value });
        await api.login(username.value, password.value);
        router.push('/dashboard');
      } catch (e) {
        error.value = e.message;
      } finally {
        loading.value = false;
      }
    }

    return { username, email, password, error, loading, submit };
  },
};
