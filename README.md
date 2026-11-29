# OBSCURA

![OBSCURA — Instruments for Unnamed Phenomena](./public/og-image.png)

> *"We build instruments for phenomena that have not yet learned their names."*

**OBSCURA** is an experimental digital installation and fictional studio website investigating the relationship between **LIGHT / MATTER / SOUND / COMPUTATION**. Built on the principle that **everything is typography**, the experience replaces conventional UI chrome, cards, and stock imagery with a continuous typographic world where words act as architecture, imagery, navigation, and 3D space.

---

## Core Experience

- **The Obscura Lens** (`src/animations/lens.ts`): A cursor-driven optical aperture that brings distant, compressed typography into focus—scaling, sharpening, and illuminating words while revealing hidden phrases (`LOOK CLOSER`, `WE SEE YOU SEEING`) only visible inside the lens. Falls back to an autonomous scan when idle or on touch devices.
- **Continuous Scroll World** (`src/animations/engine.ts`, `src/data/segments.ts`): Rather than stacked page sections, the entire site operates as a single fixed viewport choreographed across 11 scroll segments:
  - **Aperture** — Splits `OBSCURA` around the studio manifesto.
  - **01 Light** — A 3D WebGL typographic corridor (`Three.js`) where words surround the camera and react to the lens.
  - **02 Matter** — A dense typographic word-field forming a recognizable eye silhouette that reorganizes under the cursor.
  - **03 Sound** — Frequency-reactive typography paired with an optional, interaction-triggered Web Audio synthesizer.
  - **04 Computation** — Procedural grid formation (`TWO SLITS`) exploring optical decision-making.
  - **Evidence (`Works`)** — Four studio instruments (*Heliograph*, *Solar Archive*, *Lithophone*, *Two Slits*) with generative plate visuals.
  - **Practice & Coda** — Studio methodology, commissioning timeline, and closing typographic aperture.
- **Typographic Image Replacement** (`src/scenes/field/FieldRenderer.ts`, `src/typography/atlas.ts`): Renders thousands of words on a single 2D `<canvas>` using a pre-baked glyph/word atlas, smoothly morphing between `drift`, `eye`, `wave`, `grid`, and `logo` formations at 60fps without DOM bloat.
- **Letter-Morph Transitions** (`src/typography/GlyphStage.tsx`): Spatial transitions between chapters where letterforms separate, travel, and reassemble into the next concept.
- **Optional Generative Audio** (`src/utils/audio.ts`): User-initiated Web Audio drone tuned for laptop and mobile speakers, automatically pausing when the browser tab is hidden.
- **Accessibility & Graceful Fallbacks** (`src/utils/capabilities.ts`, `src/components/SceneBoundary.tsx`): Full `prefers-reduced-motion` support, keyboard navigation with skip links, touch-adapted interactions, and canvas/WebGL error boundaries with non-WebGL fallbacks.

---

## Tech Stack

- **Framework:** React 18, TypeScript, Vite
- **Animation & Scroll Choreography:** GSAP (`gsap`)
- **3D / Shaders:** Three.js (`three`) with custom GLSL vertex/fragment shaders (`src/scenes/tunnel/`)
- **Typography:** `Anybody` (variable width/weight), `Instrument Serif`, and `JetBrains Mono`

---

## Project Structure

```text
src/
├── animations/   # Scroll engine, lens state, world state, travel & choreography
├── components/   # Loader, context-aware Cursor, TopBar, ChapterIndex, Track, Veil, SceneBoundary
├── data/         # Copy, hidden lens secrets, chapter definitions, works, and scroll segments
├── dev/          # Development layout/overlap audit utilities
├── hooks/        # React hooks for layer visibility and animation ticks
├── scenes/       # Canvas Word-Field, Three.js Tunnel, and generative Work Plates
├── sections/     # Chapter layers (Aperture, Light, Matter, Sound, Computation, Works, Practice, Coda)
├── styles/       # Global layout grid, typography tokens, and responsive/reduced-motion rules
├── typography/   # Word/glyph atlas builder, typography tokens, and GlyphStage morph engine
└── utils/        # Web Audio synth, capability/reduced-motion detection, math, perf guard, viewport
```

---

## Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- npm

### Installation & Development

```bash
# Install dependencies
npm install

# Start the Vite development server
npm run dev
```

> **Note:** `vite.config.ts` enables file-system polling (`usePolling: true`) to ensure reliable hot-reloading in OneDrive-synced directories.

### Production Build

```bash
# Type-check and build for production
npm run build

# Preview the production build locally
npm run preview
```
