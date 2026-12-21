import { site } from "./config";
import { BOTTLE_FRAME } from "./products";

const { width: W, height: H } = BOTTLE_FRAME;

// The lettering on a bottle, drawn as SVG over the render. It uses the brand
// name from lib/config.ts, so renaming the store relabels every bottle.
export function labelSvg(name: string, ml: number): string {
  const small = ml <= 15;
  const room = small ? 190 : 470; // width available on the glass, in frame units
  const brand = site.name.toUpperCase();
  const tracking = 0.16;
  const size = Math.min(small ? 38 : 88, room / (brand.length * (0.66 + tracking)));
  const y = small ? 1010 : 800;
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const line = small ? 34 : 70;
  const text = (s: string, fs: number, dy: number, track: number, font: string, o: number) =>
    `<text x="${W / 2 + (fs * track) / 2}" y="${y + dy}" font-size="${fs.toFixed(1)}" letter-spacing="${(fs * track).toFixed(1)}" style="font-family:var(${font})" opacity="${o}">${esc(s)}</text>`;
  return (
    `<svg class="bottle-label" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g fill="#f3e6cc" text-anchor="middle">` +
    text(brand, size, 0, tracking, "--font-logo", 0.95) +
    `<path d="M${W / 2 - line} ${y + size * 0.62}h${line * 2}" stroke="#f3e6cc" stroke-width="${small ? 1.4 : 2}" opacity=".5"/>` +
    text(name.toUpperCase(), small ? 15 : 30, size * 0.62 + (small ? 36 : 66), 0.3, "--font-body", 0.85) +
    `</g></svg>`
  );
}
