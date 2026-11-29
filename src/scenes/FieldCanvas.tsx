import { useEffect, useRef } from 'react';
import { FieldRenderer } from './field/FieldRenderer';
import { onTick, PRIORITY } from '../animations/engine';
import { on, world } from '../animations/world';

/** The 2D word field: the ground every chapter is built on. */
export default function FieldCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    let field: FieldRenderer;
    try {
      field = new FieldRenderer(canvas);
    } catch {
      canvas.style.display = 'none';
      document.documentElement.classList.add('no-field');
      return;
    }
    const resize = () => field.resize(world.vw, world.vh, world.dpr);
    resize();
    const offs = [
      on('resize', resize),
      on('quality', () => {
        field.applyQuality();
        resize();
      }),
      onTick((dt, t) => field.update(dt, t), PRIORITY.scene),
    ];
    return () => {
      offs.forEach((o) => o());
      field.dispose();
    };
  }, []);

  return <canvas ref={ref} className="layer layer--field" aria-hidden="true" />;
}
