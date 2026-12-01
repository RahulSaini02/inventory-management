<script setup>
/*
 * The chart tooltip (state comes from composables/useChartTooltip.js). Teleported to
 * body so cards and horizontal scroll containers cannot clip it.
 */
import { ref, watch } from 'vue'

const props = defineProps({
  // { title, rows: [{ label, value }], x, y } or null
  tooltip: { type: Object, default: null }
})

const box = ref(null)
const position = ref({ left: '0px', top: '0px' })
const EDGE = 8
const GAP = 12

// Runs after the new content is in the DOM and before paint, so it can be measured
watch(() => props.tooltip, (tooltip) => {
  if (!tooltip || !box.value) return
  const { offsetWidth: width, offsetHeight: height } = box.value
  const maxLeft = document.documentElement.clientWidth - width - EDGE
  const above = tooltip.y - height - GAP
  position.value = {
    left: Math.max(EDGE, Math.min(tooltip.x - width / 2, maxLeft)) + 'px',
    // Flip below the point when there is no room above it
    top: (above >= EDGE ? above : tooltip.y + GAP) + 'px'
  }
}, { flush: 'post' })
</script>

<template>
  <Teleport to="body">
    <div v-if="tooltip" ref="box" class="chart-tooltip" role="tooltip" :style="position">
      <div class="tooltip-title">{{ tooltip.title }}</div>
      <div v-for="row in tooltip.rows" :key="row.label">{{ row.label }}: <strong>{{ row.value }}</strong></div>
    </div>
  </Teleport>
</template>

<style scoped>
.chart-tooltip {
  position: fixed;
  /* Sized by its text, not by the space left to the right of `left` */
  width: max-content;
  max-width: calc(100vw - 16px);
  background: var(--color-text);
  color: var(--color-bg);
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-md);
  padding: var(--space-2) var(--space-3);
  font-size: 0.813rem;
  font-variant-numeric: tabular-nums;
  /* Never takes the pointer from the mark underneath, which would flicker */
  pointer-events: none;
  /* Above the sticky bars, below modals (2000) */
  z-index: 1500;
}

.tooltip-title {
  color: var(--color-border-strong);
  font-weight: 600;
}
</style>
