import { useCallback, useEffect, useMemo, useState } from 'react';
import gsap from 'gsap';
import { emit, world } from './animations/world';
import { startEngine, stopEngine } from './animations/engine';
import { initLens, initModes } from './animations/lens';
import { initViewport } from './utils/viewport';
import { initAudio } from './utils/audio';
import { initPerfGuard } from './utils/perf';
import { watchReducedMotion } from './utils/capabilities';
import { fontsReady } from './typography/tokens';
import { travelTo } from './animations/travel';

import Loader from './components/Loader';
import Cursor from './components/Cursor';
import TopBar from './components/TopBar';
import ChapterIndex from './components/ChapterIndex';
import Veil from './components/Veil';
import Track from './components/Track';
import SceneBoundary from './components/SceneBoundary';
import FieldCanvas from './scenes/FieldCanvas';
import TunnelCanvas from './scenes/TunnelCanvas';
import GlyphStage from './typography/GlyphStage';

import Aperture from './sections/Aperture';
import Light from './sections/Light';
import Matter from './sections/Matter';
import Sound from './sections/Sound';
import Computation from './sections/Computation';
import Works from './sections/Works';
import Practice from './sections/Practice';
import Coda from './sections/Coda';

export default function App() {
  const [fonts, setFonts] = useState(false);
  const [loading, setLoading] = useState(true);
  const ready = useMemo(() => fontsReady().then(() => setFonts(true)), []);

  useEffect(() => {
    const offs = [initViewport(), initLens(), initModes(), initAudio(), initPerfGuard()];
    offs.push(
      watchReducedMotion((r) => {
        world.env.reduced = r;
        document.documentElement.classList.toggle('is-reduced', r);
        emit('resize');
      }),
    );
    startEngine();
    return () => {
      offs.forEach((o) => o());
      stopEngine();
    };
  }, []);

  const onDone = useCallback(() => {
    // leave the loader's GSAP context first, or its revert would undo the entrance
    setTimeout(() => {
      world.ready = true;
      emit('ready');
      gsap.to(world, { intro: 1, duration: world.env.reduced ? 0.6 : 1.8, ease: 'power2.out' });
      setTimeout(() => setLoading(false), 1400);
    }, 0);
  }, []);

  return (
    <>
      <a
        href="#coda"
        className="skip mono"
        onClick={(e) => {
          e.preventDefault();
          travelTo('coda', 'OBSCURA', '∞', null, 0.6);
        }}
      >
        Skip the installation — go to contact
      </a>
      <TopBar />
      <main className="world" id="main">
        {fonts && (
          <>
            <SceneBoundary name="field">
              <FieldCanvas />
            </SceneBoundary>
            <SceneBoundary name="tunnel">
              <TunnelCanvas />
            </SceneBoundary>
          </>
        )}
        <GlyphStage />
        <Aperture />
        <Light />
        <Matter />
        <Sound />
        <Computation />
        <SceneBoundary name="plate">
          <Works />
        </SceneBoundary>
        <Practice />
        <Coda />
      </main>
      <ChapterIndex />
      <Veil />
      <Cursor />
      <Track />
      {loading && <Loader ready={ready} onDone={onDone} />}
    </>
  );
}
