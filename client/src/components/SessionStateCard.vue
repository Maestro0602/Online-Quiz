<template>
  <section class="state-stage" :class="{ 'animate-pop': !loading }">
    <div class="state-card card-kahoot">
      <div v-if="loading" class="spinner"></div>
      <h2>{{ title }}</h2>
      <p>{{ message }}</p>
      <div v-if="$slots.default" class="state-actions">
        <slot />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
defineProps<{
  title: string;
  message: string;
  loading?: boolean;
}>();
</script>

<style scoped>
.state-stage {
  display: flex;
  justify-content: center;
  padding: 36px 14px;
}

.state-card {
  max-width: 520px;
  width: 100%;
  text-align: center;
  padding: 36px 26px;
}

.state-card h2 {
  font-size: 1.8rem;
  font-weight: 900;
  color: var(--theme-card-text);
  margin-bottom: 10px;
}

.state-card p {
  font-weight: 600;
  opacity: 0.85;
  margin-bottom: 22px;
}

.state-actions {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 12px;
}
</style>
