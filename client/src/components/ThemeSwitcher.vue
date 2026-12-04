<template>
  <div ref="dropdownRef" class="theme-dropdown">
    <button
      type="button"
      class="theme-toggle-btn"
      @click="isOpen = !isOpen"
      aria-label="Select Theme"
    >
      <span class="theme-swatch" :style="{ backgroundColor: currentTheme.previewColor }"></span>
      <span>{{ currentTheme.label }}</span>
      <span class="dropdown-arrow" :class="{ open: isOpen }">▼</span>
    </button>
    <div v-if="isOpen" class="theme-menu">
      <button
        v-for="t in themes"
        :key="t.id"
        type="button"
        class="theme-menu-item"
        :class="{ active: currentThemeId === t.id }"
        @click="handleSelect(t.id)"
      >
        <span class="theme-swatch" :style="{ backgroundColor: t.previewColor }"></span>
        <span>{{ t.label }}</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { useTheme } from '../composables/useTheme';
import { ThemeId } from '../config/themes';

const { themes, currentThemeId, currentTheme, setTheme } = useTheme();
const isOpen = ref(false);
const dropdownRef = ref<HTMLElement | null>(null);

function handleSelect(id: ThemeId) {
  setTheme(id);
  isOpen.value = false;
}

function onDocumentClick(e: MouseEvent) {
  if (dropdownRef.value && !dropdownRef.value.contains(e.target as Node)) {
    isOpen.value = false;
  }
}

onMounted(() => {
  document.addEventListener('click', onDocumentClick);
});

onUnmounted(() => {
  document.removeEventListener('click', onDocumentClick);
});
</script>

<style scoped>
.theme-dropdown {
  position: relative;
}

.theme-toggle-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  background-color: transparent;
  color: var(--theme-logo);
  border: 1.5px solid var(--theme-card-border);
  padding: 6px 14px;
  border-radius: 8px;
  font-family: inherit;
  font-size: 0.85rem;
  font-weight: 700;
  cursor: pointer;
  outline: none;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.theme-toggle-btn:hover {
  border-color: var(--theme-logo);
}

.theme-swatch {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  border: 1.5px solid rgba(255, 255, 255, 0.75);
  flex-shrink: 0;
}

.dropdown-arrow {
  font-size: 0.6rem;
  transition: transform 0.2s ease;
}

.dropdown-arrow.open {
  transform: rotate(180deg);
}

.theme-menu {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  min-width: 170px;
  background-color: var(--theme-navbar-bg);
  border: 1.5px solid var(--theme-card-border);
  border-radius: 8px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  z-index: 200;
}

.theme-menu-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  text-align: left;
  background: transparent;
  border: none;
  color: var(--theme-logo);
  padding: 10px 14px;
  font-family: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease, opacity 0.15s ease;
}

.theme-menu-item:hover {
  background-color: rgba(255, 255, 255, 0.08);
}

.theme-menu-item.active {
  background-color: var(--theme-card-border);
  color: var(--theme-card-bg);
  font-weight: 700;
}
</style>
