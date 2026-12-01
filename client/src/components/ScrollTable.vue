<script setup>
/*
 * Scroll container for comparison tables. While the table is wider than its card the
 * first column sticks, a hint and edge shadow show there is more, and the container
 * is a focusable, named region. When everything fits it adds nothing visible.
 */
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from '../composables/useI18n'

defineProps({
  label: { type: String, required: true }
})

const { t } = useI18n()
const scroller = ref(null)
const overflowing = ref(false)
const moreToRight = ref(false)
let observer = null

const measure = () => {
  const el = scroller.value
  if (!el) return
  overflowing.value = el.scrollWidth > el.clientWidth + 1
  // 1px tolerance: fractional widths can leave scrollLeft just short of the end
  moreToRight.value = el.scrollLeft + el.clientWidth < el.scrollWidth - 1
}

onMounted(() => {
  observer = new ResizeObserver(measure)
  observer.observe(scroller.value)
  // The table itself resizes when the data or the language changes
  if (scroller.value.firstElementChild) observer.observe(scroller.value.firstElementChild)
  measure()
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div class="scroll-table" :class="{ overflowing, 'more-right': moreToRight }">
    <p v-if="overflowing" class="scroll-hint">{{ t('responsiveTable.scrollHint') }}</p>
    <div class="scroll-frame">
      <div
        ref="scroller"
        class="table-container"
        :role="overflowing ? 'region' : undefined"
        :aria-label="overflowing ? label : undefined"
        :tabindex="overflowing ? 0 : undefined"
        @scroll.passive="measure"
      >
        <slot />
      </div>
    </div>
  </div>
</template>

<style scoped>
.scroll-hint {
  margin-bottom: var(--space-2);
  font-size: var(--text-xs);
  color: var(--color-muted);
}

.scroll-frame {
  position: relative;
}

/* Fades the right edge while columns remain off screen */
.more-right .scroll-frame::after {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 24px;
  background: linear-gradient(to right, transparent, rgba(15, 23, 42, 0.14));
  pointer-events: none;
}

.overflowing :deep(th:first-child),
.overflowing :deep(td:first-child) {
  position: sticky;
  left: 0;
  z-index: 1;
  /* Opaque, so scrolled columns do not show through */
  background: var(--color-surface);
  box-shadow: 1px 0 0 var(--color-border);
}

.overflowing :deep(tbody tr:hover td:first-child) {
  background: var(--color-bg);
}
</style>
