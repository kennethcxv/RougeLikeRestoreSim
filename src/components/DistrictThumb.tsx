import { useEffect, useRef } from 'react';
import type { District } from '../game/types';
import { drawDistrict } from '../render/snapshot';

export function DistrictThumb({
  district,
  biomeId,
  mode,
  size = 320,
}: {
  district: District;
  biomeId: string;
  mode: 'before' | 'after';
  size?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawDistrict(ctx, district, biomeId, size, mode);
  }, [district, biomeId, mode, size]);

  return <canvas ref={ref} className="district-thumb" style={{ width: size, height: size }} />;
}
