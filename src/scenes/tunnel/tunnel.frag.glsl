precision highp float;

uniform sampler2D uAtlas;
uniform vec2 uLens;
uniform float uLensR;
uniform float uAspect;
uniform vec3 uPaper;
uniform vec3 uAccent;
uniform float uOpacity;
uniform float uTime;
uniform float uMode;
uniform float uFinal;

varying vec2 vUv;
varying vec2 vScreen;
varying float vFog;
varying float vSeed;
varying float vKind;

void main() {
  float glyph = texture2D(uAtlas, vUv).a;
  if (glyph < 0.02) discard;

  vec2 d = vScreen - uLens;
  d.x *= uAspect;
  float dist = length(d);
  float r = uLensR * (1.0 + uMode * 0.6);
  // the lens is the only light in the corridor
  float beam = exp(-(dist * dist) / (r * r * 0.55));
  float rim = smoothstep(r * 0.9, r * 1.0, dist) * (1.0 - smoothstep(r * 1.0, r * 1.12, dist));
  float flicker = 0.85 + 0.15 * sin(uTime * 0.0015 + vSeed * 40.0);
  float ambient = 0.09 + 0.1 * vSeed;
  float light = ambient * flicker + beam * 1.35 + rim * 0.12;

  float accent = step(0.5, mod(vKind, 2.0));
  float isFinal = step(1.5, vKind);
  vec3 col = mix(uPaper, uAccent, clamp(accent * (0.35 + beam) + beam * beam * 0.18, 0.0, 1.0));
  float a = glyph * vFog * light;
  if (isFinal > 0.5) {
    col = uPaper;
    a = glyph * (0.8 + beam * 0.2) * uFinal;
  }
  a *= uOpacity;
  gl_FragColor = vec4(col * a, a);
}
