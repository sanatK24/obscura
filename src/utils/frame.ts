import { world } from '../animations/world';

/**
 * The frame: one grid shared by every layer. The top bar and the chapter
 * index own fixed bands at the top and bottom of the screen; all chapter
 * content lives between them, so nothing can slide into the chrome.
 *
 * These numbers mirror the CSS custom properties --gutter, --frame-top,
 * --frame-bottom and --mark-h in global.css. Canvas and the travelling
 * chapter word read them here so they land exactly in the reserved rows.
 */
export interface FrameMetrics {
  gutter: number;
  top: number;
  bottom: number;
  markH: number;
  /** vertical centre of the chapter mark row */
  markY: number;
  /** x where the docked chapter word starts (after "02 —") */
  dockX: number;
}

export function frameMetrics(): FrameMetrics {
  const w = world.vw;
  if (w < 720) return make(16, 60, 76, 20);
  if (world.vh <= 500) return make(16, 50, 52, 18);
  if (w >= 1800) return make(40, 96, 100, 24);
  return make(28, 78, 88, 22);
}

function make(gutter: number, top: number, bottom: number, markH: number): FrameMetrics {
  return { gutter, top, bottom, markH, markY: top + markH / 2, dockX: gutter + 44 };
}

/** the free height between the reserved bands */
export function frameHeight() {
  const f = frameMetrics();
  return world.vh - f.top - f.bottom;
}
