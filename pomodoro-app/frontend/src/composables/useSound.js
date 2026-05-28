// Soft chime using Web Audio API — no audio files needed
export function useSound() {
  function playChime(type = 'done') {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)()
      const notes = type === 'done'
        ? [880, 1108, 1318]   // A5, C#6, E6 — major chord ascending
        : [660, 550]           // break start: descending

      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.type = 'sine'
        const t = ctx.currentTime + i * 0.18
        osc.frequency.setValueAtTime(freq, t)
        gain.gain.setValueAtTime(0, t)
        gain.gain.linearRampToValueAtTime(0.18, t + 0.05)
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6)
        osc.start(t)
        osc.stop(t + 0.65)
      })
    } catch { /* AudioContext not available */ }
  }

  function playTick() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.type = 'square'
      osc.frequency.setValueAtTime(1200, ctx.currentTime)
      gain.gain.setValueAtTime(0.04, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04)
      osc.start(ctx.currentTime)
      osc.stop(ctx.currentTime + 0.05)
    } catch { /* */ }
  }

  return { playChime, playTick }
}
