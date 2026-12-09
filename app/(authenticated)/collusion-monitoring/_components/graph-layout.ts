import { between, rng } from "@/lib/analytics-mock"

/** Drawing area of the network (SVG viewBox units). */
export const GRAPH_W = 1000
export const GRAPH_H = 560

/**
 * Seeded force-directed layout (Fruchterman–Reingold), so the same network
 * always draws the same way. Returns positions inside the drawing area,
 * leaving room for labels and the caption at the bottom.
 */
export function layoutGraph(ids: string[], links: [string, string][], seed: string) {
  const r = rng(seed)
  const n = ids.length
  const index = new Map(ids.map((id, i) => [id, i]))
  const E = links.map(([a, b]) => [index.get(a)!, index.get(b)!] as const)
  const pos = ids.map(() => ({ x: between(r, 200, 800), y: between(r, 120, 440) }))
  const k = Math.sqrt((GRAPH_W * GRAPH_H) / Math.max(1, n)) * 0.7
  let t = GRAPH_W / 10

  for (let it = 0; it < 400; it++) {
    const d = pos.map(() => ({ x: 0, y: 0 }))
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const dx = pos[i].x - pos[j].x
        const dy = (pos[i].y - pos[j].y) * 1.6 // labels are wide: push apart vertically more
        const dist = Math.max(1, Math.hypot(dx, dy))
        const f = (k * k) / dist
        d[i].x += (dx / dist) * f
        d[i].y += (dy / dist) * f
        d[j].x -= (dx / dist) * f
        d[j].y -= (dy / dist) * f
      }
    }
    for (const [a, b] of E) {
      const dx = pos[a].x - pos[b].x
      const dy = pos[a].y - pos[b].y
      const dist = Math.max(1, Math.hypot(dx, dy))
      const f = (dist * dist) / k
      d[a].x -= (dx / dist) * f
      d[a].y -= (dy / dist) * f
      d[b].x += (dx / dist) * f
      d[b].y += (dy / dist) * f
    }
    for (let i = 0; i < n; i++) {
      // Gentle pull to the centre keeps separate groups on screen.
      d[i].x += (GRAPH_W / 2 - pos[i].x) * 0.05
      d[i].y += (GRAPH_H / 2 - pos[i].y) * 0.05
      const len = Math.max(1e-6, Math.hypot(d[i].x, d[i].y))
      pos[i].x += (d[i].x / len) * Math.min(len, t)
      pos[i].y += (d[i].y / len) * Math.min(len, t)
    }
    t = Math.max(1, t * 0.985)
  }

  // Stretch to fill the area: x 8%–92%, y 9%–84% (the caption sits below).
  const xs = pos.map((p) => p.x)
  const ys = pos.map((p) => p.y)
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const [minX, maxX, minY, maxY] = [80, GRAPH_W - 80, 45, GRAPH_H * 0.84]
  const sx = (v: number) => (x1 > x0 ? minX + ((v - x0) / (x1 - x0)) * (maxX - minX) : GRAPH_W / 2)
  const sy = (v: number) => (y1 > y0 ? minY + ((v - y0) / (y1 - y0)) * (maxY - minY) : GRAPH_H / 2)
  // Blend each axis with its rank so one outlier can't squeeze everyone else together.
  const rank = (vals: number[]) => {
    const order = vals.map((v, i) => [v, i] as const).sort((a, b) => a[0] - b[0])
    const out = new Array<number>(vals.length)
    order.forEach(([, i], k) => (out[i] = vals.length > 1 ? k / (vals.length - 1) : 0.5))
    return out
  }
  const rx = rank(xs)
  const ry = rank(ys)
  const out = pos.map((p, i) => ({
    x: (sx(p.x) + minX + rx[i] * (maxX - minX)) / 2,
    y: (sy(p.y) + minY + ry[i] * (maxY - minY)) / 2,
  }))

  // Label collision pass: each node + label takes about BOX_W × BOX_H units;
  // push overlapping pairs apart along the axis that needs the smaller move.
  const BOX_W = 150
  const BOX_H = 56
  for (let it = 0; it < 300; it++) {
    let moved = false
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const dx = out[j].x - out[i].x
        const dy = out[j].y - out[i].y
        const ox = BOX_W - Math.abs(dx)
        const oy = BOX_H - Math.abs(dy)
        if (ox <= 0 || oy <= 0) continue
        moved = true
        if (ox / BOX_W < oy / BOX_H) {
          const s = (dx >= 0 ? 1 : -1) * (ox / 2 + 0.5)
          out[i].x -= s
          out[j].x += s
        } else {
          const s = (dy >= 0 ? 1 : -1) * (oy / 2 + 0.5)
          out[i].y -= s
          out[j].y += s
        }
      }
    }
    for (const p of out) {
      p.x = Math.min(maxX, Math.max(minX, p.x))
      p.y = Math.min(maxY, Math.max(minY, p.y))
    }
    if (!moved) break
  }
  return new Map(ids.map((id, i) => [id, { x: Math.round(out[i].x), y: Math.round(out[i].y) }]))
}
