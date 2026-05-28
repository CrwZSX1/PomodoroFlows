import { onMounted, onBeforeUnmount } from 'vue'

export function useHotkeys(bindings) {
  function handler(e) {
    // Escape dismisses always; other keys skip when typing
    if (e.key !== 'Escape' && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return
    const key = [
      e.ctrlKey && 'ctrl',
      e.shiftKey && 'shift',
      e.altKey && 'alt',
      e.key,
    ].filter(Boolean).join('+')

    const fn = bindings[key] || bindings[e.key]
    if (fn) {
      e.preventDefault()
      fn(e)
    }
  }

  onMounted(() => window.addEventListener('keydown', handler))
  onBeforeUnmount(() => window.removeEventListener('keydown', handler))
}
