import * as THREE from 'three';
import { world } from '../../animations/world';
import { buildAtlas, type Atlas } from '../../typography/atlas';
import { COLORS, FONTS } from '../../typography/tokens';
import { TUNNEL_WORDS } from '../../data/content';
import { clamp, damp } from '../../utils/math';
import { layoutTunnel, TUNNEL_END_Z, TUNNEL_START } from './tunnelLayout';
import fragmentShader from './tunnel.frag.glsl?raw';
import vertexShader from './tunnel.vert.glsl?raw';

export interface TunnelLike {
  resize(w: number, h: number, dpr: number): void;
  render(progress: number, dt: number, t: number, opacity: number): void;
  dispose(): void;
}

/**
 * THE CORRIDOR OF LIGHT
 *
 * Thousands of words lining a cylinder, drawn in one instanced call. The
 * camera dollies through it with scroll. The lens is the only light source:
 * words are dark until the visitor's lens illuminates them, so reading the
 * corridor is literally an act of shining light on it.
 */
export class TunnelScene implements TunnelLike {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(62, 1, 1, 4200);
  private mesh: THREE.InstancedMesh;
  private material: THREE.ShaderMaterial;
  private geometry: THREE.PlaneGeometry;
  private texture: THREE.CanvasTexture;
  private atlas: Atlas;
  private fov = 62;
  private roll = 0;
  onLost?: () => void;

  constructor(canvas: HTMLCanvasElement, count: number) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);

    this.atlas = buildAtlas(
      TUNNEL_WORDS.map((t) => ({ text: t, color: '#ffffff' })),
      `700 88px ${FONTS.display}`,
      88,
      14,
    );
    this.texture = new THREE.CanvasTexture(this.atlas.canvas);
    this.texture.flipY = false;
    this.texture.generateMipmaps = true;
    this.texture.minFilter = THREE.LinearMipmapLinearFilter;
    this.texture.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());

    const words = layoutTunnel(count, this.atlas.entries, TUNNEL_WORDS);
    const n = words.length;
    this.geometry = new THREE.PlaneGeometry(1, 1);
    const uvRect = new Float32Array(n * 4);
    const meta = new Float32Array(n * 2);

    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uAtlas: { value: this.texture },
        uLens: { value: new THREE.Vector2() },
        uLensR: { value: 0.3 },
        uAspect: { value: 1 },
        uPaper: { value: new THREE.Color(COLORS.paper) },
        uAccent: { value: new THREE.Color(COLORS.accent) },
        uOpacity: { value: 1 },
        uTime: { value: 0 },
        uMode: { value: 0 },
        uFinal: { value: 1 },
      },
    });

    this.mesh = new THREE.InstancedMesh(this.geometry, this.material, n);
    this.mesh.frustumCulled = false;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const qy = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2);
    const qz = new THREE.Quaternion();
    const zAxis = new THREE.Vector3(0, 0, 1);
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();
    const W = this.atlas.width, H = this.atlas.height;
    words.forEach((w, i) => {
      const e = this.atlas.entries[w.word];
      const aspect = e.w / e.h;
      pos.set(w.x, w.y, w.z);
      if (Number.isNaN(w.angle)) q.identity();
      else q.copy(qz.setFromAxisAngle(zAxis, w.angle)).multiply(qy);
      scl.set(w.h * aspect, w.h, 1);
      m.compose(pos, q, scl);
      this.mesh.setMatrixAt(i, m);
      uvRect.set([e.x / W, e.y / H, e.w / W, e.h / H], i * 4);
      meta.set([w.seed, w.accent + (i === n - 1 ? 2 : 0)], i * 2);
    });
    this.geometry.setAttribute('aUv', new THREE.InstancedBufferAttribute(uvRect, 4));
    this.geometry.setAttribute('aMeta', new THREE.InstancedBufferAttribute(meta, 2));
    this.mesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.mesh);

    canvas.addEventListener('webglcontextlost', this.handleLost, false);
  }

  private handleLost = (e: Event) => {
    e.preventDefault();
    this.onLost?.();
  };

  /** reduce the instance count without rebuilding buffers */
  setDensity(fraction: number) {
    this.mesh.count = Math.max(200, Math.floor(this.mesh.instanceMatrix.count * fraction));
  }

  resize(w: number, h: number, dpr: number) {
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.material.uniforms.uAspect.value = w / h;
  }

  render(progress: number, dt: number, t: number, opacity: number) {
    const reduced = world.env.reduced;
    const p = clamp(progress, 0, 1);
    const travel = TUNNEL_START - 40 - p * (TUNNEL_START - 40 - (TUNNEL_END_Z + 170));
    const cam = this.camera;
    cam.position.z = travel;

    // the camera leans toward the lens a little: you look where you shine
    const nx = world.pointer.nx, ny = world.pointer.ny;
    const look = reduced ? 0.03 : 0.11;
    cam.rotation.order = 'YXZ';
    cam.rotation.y += (-nx * look - cam.rotation.y) * damp(3, dt);
    cam.rotation.x += (-ny * look * 0.7 - cam.rotation.x) * damp(3, dt);
    // a slow quarter-turn through the corridor that levels out on arrival
    const rollTarget = reduced ? 0 : Math.sin(p * Math.PI) * 0.55 + world.scroll.vNorm * 0.25;
    this.roll += (rollTarget - this.roll) * damp(3, dt);
    cam.rotation.z = this.roll;
    // velocity widens the lens of the camera: speed feels like speed
    const fovTarget = 62 + (reduced ? 0 : Math.abs(world.scroll.vNorm) * 18) - p * 6;
    this.fov += (fovTarget - this.fov) * damp(5, dt);
    cam.fov = this.fov;
    cam.updateProjectionMatrix();

    const L = world.lens;
    const u = this.material.uniforms;
    u.uLens.value.set((L.x / world.vw) * 2 - 1, -((L.y / world.vh) * 2 - 1));
    u.uLensR.value = (L.r / world.vh) * 2 * 1.25;
    u.uOpacity.value = opacity;
    u.uTime.value = t;
    u.uMode.value = world.modeW.light;
    u.uFinal.value = 1 - clamp((p - 0.9) / 0.08);
    this.renderer.render(this.scene, cam);
  }

  dispose() {
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleLost);
    this.geometry.dispose();
    this.material.dispose();
    this.texture.dispose();
    this.mesh.dispose();
    this.renderer.dispose();
  }
}
