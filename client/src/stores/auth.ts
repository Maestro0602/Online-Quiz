import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { User, UserRole } from '@quizchaos/shared';

const STORAGE_KEY = 'quizchaos_user';

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null);
  const token = ref<string | null>(null);
  const demoUsers = ref<User[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  // Initialize from localStorage
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      user.value = parsed.user;
      token.value = parsed.token;
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  const isAuthenticated = computed(() => !!user.value);
  const isInstructor = computed(() => user.value?.role === 'instructor' || user.value?.role === 'teacher');
  const isHost = computed(() => isInstructor.value || user.value?.role === 'host');
  const isStudent = computed(() => user.value?.role === 'student' || user.value?.role === 'user');

  async function fetchDemoUsers() {
    try {
      const res = await fetch('/api/auth/demo-users');
      if (res.ok) {
        const data = await res.json();
        demoUsers.value = data.users;
      }
    } catch (err) {
      console.warn('Failed to load demo users', err);
    }
  }

  async function login(email: string, password = 'password123') {
    loading.value = true;
    error.value = null;
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Login failed');
      }
      user.value = data.user;
      token.value = data.token;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ user: data.user, token: data.token }));
      return true;
    } catch (err: any) {
      error.value = err.message || 'An error occurred during login';
      return false;
    } finally {
      loading.value = false;
    }
  }

  async function register(
    name: string,
    email: string,
    role: UserRole,
    password = 'password123',
    avatar?: string,
    hostCode?: string
  ) {
    loading.value = true;
    error.value = null;
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, role, password, avatar, host_code: hostCode || undefined })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Registration failed');
      }
      user.value = data.user;
      token.value = data.token;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ user: data.user, token: data.token }));
      return true;
    } catch (err: any) {
      error.value = err.message || 'An error occurred during registration';
      return false;
    } finally {
      loading.value = false;
    }
  }

  async function quickSwitchUser(targetUser: User): Promise<boolean> {
    error.value = null;
    try {
      const res = await fetch('/api/auth/demo-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: targetUser.id })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        user.value = data.user;
        token.value = data.token;
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ user: data.user, token: data.token }));
        return true;
      }
      error.value = data?.error || 'Demo login is disabled';
      return false;
    } catch {
      error.value = 'Demo login is currently unavailable';
      return false;
    }
  }

  function setGuestUser(guestUser: User) {
    user.value = guestUser;
    token.value = null;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ user: guestUser, token: null }));
  }

  function logout() {
    user.value = null;
    token.value = null;
    localStorage.removeItem(STORAGE_KEY);
  }

  return {
    user,
    token,
    demoUsers,
    loading,
    error,
    isAuthenticated,
    isInstructor,
    isHost,
    isStudent,
    login,
    register,
    quickSwitchUser,
    setGuestUser,
    logout,
    fetchDemoUsers
  };
});

