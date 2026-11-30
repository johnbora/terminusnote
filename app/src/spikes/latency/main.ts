// P0.5 spike 1, condition (b): the shortest web path from Pencil to pixels.
// Pointer events (coalesced) drawn straight to a 2D canvas, black ink on white, so the
// filmed comparison with PencilKit (a) and tldraw (c) isolates Safari's own cost.
const canvas = document.getElementById('c') as HTMLCanvasElement
const stats = document.getElementById('stats') as HTMLElement
// `desynchronized` asks for a low-latency canvas where the browser supports it.
const ctx = canvas.getContext('2d', {
  desynchronized: true,
  alpha: false,
}) as CanvasRenderingContext2D

function resize() {
  const dpr = window.devicePixelRatio || 1
  canvas.width = Math.round(innerWidth * dpr)
  canvas.height = Math.round(innerHeight * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, innerWidth, innerHeight)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#111'
}
resize()
addEventListener('resize', resize)
document.getElementById('clear')!.addEventListener('click', resize)

let last: { x: number; y: number } | null = null
let events = 0
let samples = 0
let windowStart = performance.now()
const supportsPredicted = 'getPredictedEvents' in PointerEvent.prototype

canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId)
  last = { x: e.clientX, y: e.clientY }
})
canvas.addEventListener('pointermove', (e) => {
  if (!last) return
  const batch = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [e]
  events += 1
  samples += batch.length
  ctx.beginPath()
  ctx.moveTo(last.x, last.y)
  for (const p of batch) {
    ctx.lineWidth = 1.5 + (p.pressure || 0.5) * 3
    ctx.lineTo(p.clientX, p.clientY)
  }
  ctx.stroke()
  const tail = batch[batch.length - 1] ?? e
  last = { x: tail.clientX, y: tail.clientY }
})
const end = () => (last = null)
canvas.addEventListener('pointerup', end)
canvas.addEventListener('pointercancel', end)

// Event rate readout: how many pointermove events and coalesced samples per second.
setInterval(() => {
  const s = (performance.now() - windowStart) / 1000
  stats.textContent = `events ${Math.round(events / s)}/s · samples ${Math.round(samples / s)}/s · predicted events ${supportsPredicted ? 'yes' : 'no'}`
  events = 0
  samples = 0
  windowStart = performance.now()
}, 1000)
