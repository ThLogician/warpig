// controls.js
// Turns touch, trackpad, mouse, pen and keyboard input into a few plain commands for a map.
//
//   One finger, or a click    selects (tap) or paints (drag)
//   Two fingers               move the map, and a pinch zooms
//   Select and Move buttons   always work, and are the only way to switch when twoFingers is false
//
// This file knows nothing about maps. The page passes in `on`, the commands it wants to hear:
//   tap(p, selecting)  paintStart(p)  paintMove(p)  paintEnd()  paintCancel()  paintCount()
//   move(dx, dy, by)   zoom(factor, p, by)  settle()  hold(p)  hover(p)  leave()  kind(name)
// Points are { x, y } in pixels from the top left of the map element.

const SLOP = { touch: 8, pen: 4, mouse: 3 }  // how far a pointer may drift and still be a tap
const HOLD_MS = 500                          // press and hold
const PAINT_WAIT_MS = 80                     // time for a second finger to land before paint starts
const OOPS_MS = 350                          // a second finger this soon means the paint was an accident
const OOPS_COUNT = 3                         // so does one that has changed only this many places
const PINCH_START = 0.07                     // fingers must spread or close by 7% before the map zooms
const PEN_MS = 700                           // after pen use, fingers and palms only move the map
const MAC_WHEEL_STEP = 4.000244140625        // the smallest step a real mouse wheel reports on a Mac

const now = () => performance.now()
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

export class MapControls {
  constructor(el, on, options = {}) {
    this.el = el
    this.on = on
    this.twoFingers = options.twoFingers ?? true  // false: only the Select and Move buttons decide
    this.tool = options.tool ?? 'select'          // 'select' or 'move'
    this.drawing = options.drawing ?? true        // false: one finger moves the map, a tap still selects
    this.swipe = options.swipe ?? 'move'          // trackpad swipe: 'move' or 'zoom'
    this.borrowed = false                         // true while Space or the Move button is held down
    this.kind = ''
    this.pointers = new Map()
    this.reset()

    el.style.touchAction = 'none'
    const listen = (target, type, fn) => target.addEventListener(type, fn.bind(this), { passive: false })
    listen(el, 'pointerdown', this.down)
    listen(el, 'pointermove', this.moved)
    listen(el, 'pointerup', this.up)
    listen(el, 'pointercancel', this.up)
    listen(el, 'pointerleave', e => { if (e.pointerType !== 'touch') this.on.leave?.() })   // a lifted finger leaves its card up
    listen(el, 'wheel', this.wheel)
    listen(el, 'contextmenu', e => e.preventDefault())
    // Safari reports a trackpad pinch with its own events
    listen(el, 'gesturestart', e => { e.preventDefault(); this.lastScale = 1 })
    listen(el, 'gesturechange', this.safariPinch)
    listen(el, 'gestureend', e => { e.preventDefault(); this.on.settle?.() })
    listen(window, 'blur', () => { this.borrowed = false; this.reset() })
  }

  // One finger moves the map when nothing is being drawn, when Move is chosen, or while it is held down
  get moving() { return !this.drawing || this.tool === 'move' || this.borrowed }

  reset() {
    clearTimeout(this.holdTimer)
    clearTimeout(this.paintTimer)
    if (this.state === 'painting') this.on.paintCancel()
    this.pointers.clear()
    this.state = 'idle'
  }

  at(e) {
    const r = this.el.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  sees(kind) {
    if (kind !== this.kind) { this.kind = kind; this.on.kind?.(kind) }
  }

  // ---- fingers, mouse and pen ----

  down(e) {
    if (e.pointerType === 'pen') this.penTime = now()
    this.sees(e.pointerType === 'mouse' ? (this.kind === 'trackpad' ? 'trackpad' : 'mouse') : e.pointerType)
    try { this.el.setPointerCapture(e.pointerId) } catch { /* the pointer is already gone */ }
    this.pointers.set(e.pointerId, this.at(e))
    if (this.pointers.size === 1) this.first(e)
    else if (this.pointers.size === 2) this.second()
    // a third finger changes nothing
  }

  first(e) {
    this.start = this.at(e)
    this.startTime = now()
    this.type = e.pointerType
    this.path = [this.start]
    this.state = 'pending'
    this.palm = this.type === 'touch' && now() - (this.penTime ?? -Infinity) < PEN_MS
    if (e.button === 1) this.state = 'moving'                                     // middle button
    else if (e.button === 2) { this.state = 'held'; this.on.hold?.(this.start) }  // right button
    else if (this.type !== 'mouse') {
      this.holdTimer = setTimeout(() => {
        if (this.state !== 'pending') return
        this.state = 'held'
        this.on.hold?.(this.start)
      }, HOLD_MS)
    }
  }

  second() {
    clearTimeout(this.holdTimer)
    clearTimeout(this.paintTimer)
    if (this.state === 'painting') {
      const accident = now() - this.startTime < OOPS_MS || this.on.paintCount() <= OOPS_COUNT
      accident ? this.on.paintCancel() : this.on.paintEnd()
    }
    const [a, b] = this.pointers.values()
    this.pair = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, gap: Math.max(1, gap(a, b)), zooming: false }
    this.state = 'two'
  }

  moved(e) {
    const before = this.pointers.get(e.pointerId)
    const p = this.at(e)
    if (!before) { if (e.pointerType !== 'touch') this.on.hover?.(p); return }
    this.pointers.set(e.pointerId, p)

    if (this.state === 'pending') {
      this.path.push(p)
      if (gap(p, this.start) <= SLOP[this.type]) return
      clearTimeout(this.holdTimer)
      if (this.moving || this.palm) {
        this.state = 'moving'
        this.on.move(p.x - this.start.x, p.y - this.start.y, 'one')
      } else {
        const wait = this.type === 'touch' ? PAINT_WAIT_MS - (now() - this.startTime) : 0
        this.state = 'waiting'
        if (wait > 0) this.paintTimer = setTimeout(() => this.paint(), wait)
        else this.paint()
      }
    } else if (this.state === 'waiting') {
      this.path.push(p)
    } else if (this.state === 'painting') {
      const steps = e.getCoalescedEvents?.() ?? []
      for (const s of steps.length ? steps : [e]) this.on.paintMove(this.at(s))
    } else if (this.state === 'moving') {
      this.on.move(p.x - before.x, p.y - before.y, 'one')
    } else if (this.state === 'two') {
      this.both()
    }
  }

  paint() {
    this.state = 'painting'
    this.on.paintStart(this.path[0])
    for (const p of this.path.slice(1)) this.on.paintMove(p)
  }

  both() {
    const [a, b] = this.pointers.values()
    const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, spread = Math.max(1, gap(a, b))
    if (this.twoFingers || this.moving) this.on.move(x - this.pair.x, y - this.pair.y, 'two')
    // Two moving fingers never keep a perfect distance, so small changes don't zoom
    if (!this.pair.zooming && Math.abs(spread / this.pair.gap - 1) > PINCH_START) {
      this.pair.zooming = true
      this.pair.gap = spread
    }
    if (this.pair.zooming) {
      this.on.zoom(spread / this.pair.gap, { x, y }, 'pinch')
      this.pair.gap = spread
    }
    this.pair.x = x
    this.pair.y = y
  }

  up(e) {
    if (!this.pointers.delete(e.pointerId)) return
    clearTimeout(this.holdTimer)
    clearTimeout(this.paintTimer)
    const lost = e.type === 'pointercancel'
    if (e.pointerType === 'pen') this.penTime = now()

    if (this.state === 'pending' && !lost) this.on.tap(this.start, !this.moving && !this.palm)
    if (this.state === 'waiting' && !lost) { this.paint(); this.on.paintEnd() }
    if (this.state === 'painting') lost ? this.on.paintCancel() : this.on.paintEnd()
    if (this.state === 'moving' || this.state === 'two') this.on.settle?.()

    // After a two-finger move, the finger still on the glass must not start painting
    this.state = this.pointers.size ? 'spent' : 'idle'
  }

  // ---- trackpad and mouse wheel ----

  wheel(e) {
    e.preventDefault()
    const p = this.at(e)
    const lines = e.deltaMode === 1 ? 16 : 1
    const dx = e.deltaX * lines, dy = e.deltaY * lines
    if (e.ctrlKey) {                                       // a trackpad pinch arrives as Ctrl + wheel
      if (Math.abs(dy) < 50) this.sees('trackpad')
      this.on.zoom(Math.exp(-clamp(dy, -60, 60) * 0.01), p, 'pinch')
    } else {
      const pad = this.fromTrackpad(e)
      this.sees(pad ? 'trackpad' : 'mouse')
      if (pad && this.swipe === 'move' && (this.twoFingers || this.moving)) this.on.move(-dx, -dy, 'swipe')
      else this.on.zoom(Math.exp(-clamp(dy, -100, 100) * 0.0025), p, pad ? 'swipe' : 'wheel')
    }
    clearTimeout(this.wheelTimer)
    this.wheelTimer = setTimeout(() => this.on.settle?.(), 140)
  }

  // Browsers don't say which device rolled, so judge by how the numbers look, once per burst
  fromTrackpad(e) {
    const t = now(), same = t - (this.wheelTime ?? -Infinity) < 250
    this.wheelTime = t
    if (same) return this.padBurst
    const y = Math.abs(e.deltaY)
    if (e.deltaMode !== 0) this.padBurst = false                               // whole lines: a wheel
    else if (e.deltaX !== 0) this.padBurst = !e.shiftKey                       // sideways drift: fingers
    else if (y % MAC_WHEEL_STEP < 1e-6) this.padBurst = false                  // a wheel on a Mac
    else this.padBurst = y < 50
    return this.padBurst
  }

  safariPinch(e) {
    e.preventDefault()
    if (this.pointers.size) return                                             // fingers are handled above
    this.sees('trackpad')
    this.on.zoom(e.scale / this.lastScale, this.at(e), 'pinch')
    this.lastScale = e.scale
  }
}
