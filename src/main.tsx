import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import gsap from 'gsap';
import { world } from './animations/world';
import App from './App';
import { detectEnvironment } from './utils/capabilities';
import './styles/global.css';

detectEnvironment();
// dev-only: drive the engine from timers so it can be inspected in a background tab
if (import.meta.env.DEV && location.search.includes('timer')) {
  setInterval(() => gsap.ticker.tick(), 16);
  setTimeout(() => gsap.ticker.lagSmoothing(0), 400);
}
if (import.meta.env.DEV) {
  (window as unknown as { __world: typeof world }).__world = world;
  import('./dev/audit');
  import('./utils/audio').then((m) => ((window as unknown as { __drone: unknown }).__drone = m.drone));
}
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
