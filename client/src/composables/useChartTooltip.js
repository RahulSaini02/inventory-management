import { ref, onMounted, onBeforeUnmount } from 'vue'

// Shared hover, focus and tap behaviour for chart marks; components/ChartTooltip.vue draws it.
// Content is { title, rows: [{ label, value }] } with values already formatted.

// Text for a mark's aria-label, so it says the same as the tooltip
export const describeTooltip = ({ title, rows }) =>
  `${title} ${rows.map(row => `${row.label}: ${row.value}`).join(', ')}`

const topCentre = (element) => {
  const rect = element.getBoundingClientRect()
  return { x: rect.left + rect.width / 2, y: rect.top }
}

// False once a point has been scrolled off screen or out of a horizontal scroller
const isVisible = (element, { x, y }) => {
  if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) return false
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    if (parent.scrollWidth > parent.clientWidth && getComputedStyle(parent).overflowX !== 'visible') {
      const rect = parent.getBoundingClientRect()
      if (x < rect.left || x > rect.right) return false
    }
  }
  return true
}

export function useChartTooltip() {
  // x and y are viewport coordinates
  const tooltip = ref(null)
  let target = null
  let anchor = topCentre

  const hideTooltip = () => {
    tooltip.value = null
    target = null
  }

  const show = (element, content, point, anchorFor) => {
    target = element
    anchor = anchorFor
    tooltip.value = { ...content, ...point }
  }

  // Listeners for one mark, for use as v-on="tooltipEvents(...)".
  // `getContent` runs at event time. `anchorFor(element)` places the tooltip when there
  // is no pointer (keyboard focus, scrolling).
  const tooltipEvents = (getContent, anchorFor = topCentre) => {
    const atPointer = (event) => {
      const element = event.currentTarget
      // A click from assistive technology or element.click() has no real pointer position
      // (detail 0, coordinates 0,0); anchor to the mark instead of the viewport corner
      const synthetic = event.type === 'click' && event.detail === 0
      const point = synthetic ? anchorFor(element) : { x: event.clientX, y: event.clientY }
      show(element, getContent(), point, anchorFor)
    }
    // A finger "enters" and "leaves" around every tap and swipe, so hover is for mouse and pen
    const hover = (event) => { if (event.pointerType !== 'touch') atPointer(event) }
    return {
      pointerenter: hover,
      pointermove: hover,
      pointerleave: (event) => {
        if (event.pointerType !== 'touch' && target === event.currentTarget) hideTooltip()
      },
      click: atPointer,
      focus: (event) => {
        const element = event.currentTarget
        // Pointer focus is already handled above; re-anchoring then would make it jump
        if (element.matches(':focus-visible')) show(element, getContent(), anchorFor(element), anchorFor)
      },
      blur: (event) => { if (target === event.currentTarget) hideTooltip() }
    }
  }

  // The tooltip is fixed to the viewport, so it has to follow its mark. Hiding on scroll
  // instead would lose it when tabbing scrolls a mark into view.
  const follow = () => {
    if (!target) return
    if (!target.isConnected) return hideTooltip()
    const point = anchor(target)
    if (!isVisible(target, point)) return hideTooltip()
    tooltip.value = { ...tooltip.value, ...point }
  }

  // Touch has no hover-out, so a press anywhere else dismisses
  const dismissOutside = (event) => {
    if (target && !target.contains(event.target)) hideTooltip()
  }
  const dismissOnEscape = (event) => {
    if (event.key === 'Escape') hideTooltip()
  }

  onMounted(() => {
    window.addEventListener('scroll', follow, true)
    window.addEventListener('resize', follow)
    document.addEventListener('pointerdown', dismissOutside, true)
    document.addEventListener('keydown', dismissOnEscape)
  })
  onBeforeUnmount(() => {
    window.removeEventListener('scroll', follow, true)
    window.removeEventListener('resize', follow)
    document.removeEventListener('pointerdown', dismissOutside, true)
    document.removeEventListener('keydown', dismissOnEscape)
  })

  return { tooltip, tooltipEvents, hideTooltip }
}
