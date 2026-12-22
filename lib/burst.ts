// Lets any part of the page set off the scent show in components/ScentMist:
// a burst of perfume at a point on screen, or just a new background colour.

export type BurstDetail = { x: number; y: number; color: string; power: number };

export function burstAt(x: number, y: number, color: string, power = 1) {
  window.dispatchEvent(new CustomEvent<BurstDetail>("scent:burst", { detail: { x, y, color, power } }));
}

export function burstFrom(el: Element | null, color: string, power = 1) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  burstAt(r.left + r.width / 2, r.top + r.height / 2, color, power);
}

export function tintPage(color: string) {
  window.dispatchEvent(new CustomEvent<string>("scent:tint", { detail: color }));
}
