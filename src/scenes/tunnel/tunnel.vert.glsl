attribute vec4 aUv;
attribute vec2 aMeta;

varying vec2 vUv;
varying vec2 vScreen;
varying float vFog;
varying float vSeed;
varying float vKind;

void main() {
  vUv = vec2(aUv.x + uv.x * aUv.z, aUv.y + (1.0 - uv.y) * aUv.w);
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  vScreen = gl_Position.xy / gl_Position.w;
  float depth = -mv.z;
  // words emerge from darkness ahead and vanish just before the lens of the camera
  vFog = smoothstep(2300.0, 500.0, depth) * smoothstep(8.0, 70.0, depth);
  vSeed = aMeta.x;
  vKind = aMeta.y;
}
