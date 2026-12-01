import { ref, readonly } from 'vue'

// Below this width record tables are replaced by cards (see components/RecordCards.vue).
// One shared listener for the whole app; keep in step with the 639px media queries.
const query = window.matchMedia('(max-width: 639px)')
const isPhone = ref(query.matches)
query.addEventListener('change', (event) => { isPhone.value = event.matches })

export function useIsPhone() {
  return readonly(isPhone)
}
