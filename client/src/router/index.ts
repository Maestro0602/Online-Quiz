import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/auth';
import HomeView from '../views/HomeView.vue';
import LoginView from '../views/LoginView.vue';
import InstructorDashboardView from '../views/InstructorDashboardView.vue';
import QuizEditorView from '../views/QuizEditorView.vue';
import HostGameView from '../views/HostGameView.vue';
import StudentGameView from '../views/StudentGameView.vue';
import SummaryView from '../views/SummaryView.vue';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView
    },
    {
      path: '/login',
      name: 'login',
      component: LoginView
    },
    {
      path: '/instructor',
      name: 'instructor-dashboard',
      component: InstructorDashboardView,
      meta: { requiresHost: true }
    },
    {
      path: '/instructor/quiz/new',
      name: 'quiz-new',
      component: QuizEditorView,
      meta: { requiresInstructor: true }
    },
    {
      path: '/instructor/quiz/:id/edit',
      name: 'quiz-edit',
      component: QuizEditorView,
      meta: { requiresInstructor: true }
    },
    {
      path: '/instructor/session/:roomCode',
      name: 'host-game',
      component: HostGameView,
      meta: { requiresHost: true }
    },
    {
      path: '/play/:roomCode',
      name: 'student-game',
      component: StudentGameView
    },
    {
      path: '/summary/:roomCode',
      name: 'game-summary',
      component: SummaryView
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/'
    }
  ]
});

router.beforeEach(to => {
  const authStore = useAuthStore();

  if (to.name === 'host-game' && to.params.roomCode === 'preview') {
    return true;
  }

  if (to.meta.requiresInstructor) {
    if (!authStore.isAuthenticated) return { name: 'login' };
    if (!authStore.isInstructor) return { name: 'home' };
  }

  if (to.meta.requiresHost) {
    if (!authStore.isAuthenticated) return { name: 'login' };
    if (!authStore.isHost) return { name: 'home' };
  }

  return true;
});

export default router;

