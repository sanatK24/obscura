import { Component, type ReactNode } from 'react';

/**
 * If a rendering surface fails (driver bug, blocked canvas, memory), the
 * installation must not go dark. The surface is removed and the typographic
 * layers above it carry the story on their own.
 */
export default class SceneBoundary extends Component<{ children: ReactNode; name: string }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err: unknown) {
    document.documentElement.classList.add(`no-${this.props.name}`);
    console.warn(`[OBSCURA] ${this.props.name} surface disabled:`, err);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
