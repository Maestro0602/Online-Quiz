import { ref, computed } from 'vue';
import {
  DEFAULT_THEME_ID,
  THEME_TEMPLATES,
  ThemeId,
  getThemeTemplate
} from '../config/themes';

const THEME_STORAGE_KEY = 'app_theme';

const currentThemeId = ref<ThemeId>(
  getThemeTemplate(localStorage.getItem(THEME_STORAGE_KEY)).id
);

function applyThemeTokens(themeId: ThemeId) {
  const template = getThemeTemplate(themeId);
  currentThemeId.value = template.id;

  const root = document.documentElement;
  root.setAttribute('data-theme', template.id);
  for (const [cssVar, value] of Object.entries(template.tokens)) {
    root.style.setProperty(cssVar, value);
  }

  try {
    localStorage.setItem(THEME_STORAGE_KEY, template.id);
  } catch {}
}

export function useTheme() {
  const currentTheme = computed(() => getThemeTemplate(currentThemeId.value));

  function setTheme(themeId: ThemeId) {
    applyThemeTokens(themeId);
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    applyThemeTokens(getThemeTemplate(saved || DEFAULT_THEME_ID).id);
  }

  return {
    themes: THEME_TEMPLATES,
    currentThemeId,
    currentTheme,
    setTheme,
    initTheme
  };
}
