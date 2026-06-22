export interface RGB {
  r: number;
  g: number;
  b: number;
}

export function hexToRgb(hex: string): RGB {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function rgbStr(c: RGB, a = 1): string {
  return `rgba(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)}, ${a})`;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpRgb(a: RGB, b: RGB, t: number): RGB {
  return { r: lerp(a.r, b.r, t), g: lerp(a.g, b.g, t), b: lerp(a.b, b.b, t) };
}

export function lerpHex(a: string, b: string, t: number): string {
  return rgbStr(lerpRgb(hexToRgb(a), hexToRgb(b), t));
}

/** Pull a colour toward neutral gray (desaturation), amount 0..1. */
export function desaturate(c: RGB, amount: number): RGB {
  const gray = c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
  return lerpRgb(c, { r: gray, g: gray, b: gray }, amount);
}

export function brighten(c: RGB, amount: number): RGB {
  return { r: c.r + (255 - c.r) * amount, g: c.g + (255 - c.g) * amount, b: c.b + (255 - c.b) * amount };
}

/** Sample a list of {t, top, bottom} stops at ratio, returning interpolated pair. */
export function sampleSky(
  stops: { t: number; top: string; bottom: string }[],
  ratio: number,
): { top: string; bottom: string } {
  const r = Math.max(0, Math.min(1, ratio));
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (r >= a.t && r <= b.t) {
      const local = (r - a.t) / (b.t - a.t || 1);
      return { top: lerpHex(a.top, b.top, local), bottom: lerpHex(a.bottom, b.bottom, local) };
    }
  }
  const last = stops[stops.length - 1];
  return { top: last.top, bottom: last.bottom };
}
