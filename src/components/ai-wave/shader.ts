// A radio wave bent into a circle: a few twisting ribbons made of fine threads.
// Plain WebGL, so it does not need the 3D library that the characters use.

const VERTEX = `#version 300 es
in vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }`

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform float uTime, uEnergy, uThreads;
uniform vec3 uColors[5];
uniform vec3 uTouch; // Where the pointer is, and how strongly the wave leans towards it.
out vec4 result;

const float TAU = 6.2831853;
const float RADIUS = 0.64;

// The five colours in a loop, so the circle has no seam.
vec3 ramp(float at) {
  float x = fract(at) * 5.0;
  int i = min(int(x), 4);
  return mix(uColors[i], uColors[(i + 1) % 5], smoothstep(0.0, 1.0, x - float(i)));
}

float square(float x) { return x * x; }

void main() {
  vec2 p = (gl_FragCoord.xy * 2.0 - uSize) / min(uSize.x, uSize.y);
  float r = length(p), a = atan(p.y, p.x), t = uTime;
  float px = 2.0 / min(uSize.x, uSize.y);
  float lean = uTouch.z * exp(-dot(p - uTouch.xy, p - uTouch.xy) * 5.0);
  vec3 light = vec3(0.0);

  for (int i = 0; i < 6; i++) {
    float k = float(i), way = i % 2 == 0 ? 1.0 : -1.0;
    // Louder and quieter parts travel around the circle.
    float loud = 0.5 + 0.5 * sin(a * float(2 + i % 3) + t * (0.5 + 0.12 * k) * way + k * 1.7);
    float loud2 = 0.5 + 0.5 * sin(a * float(3 + i % 2) - t * (0.34 + 0.07 * k) * way + k * 2.9);
    float reach = mix(0.05, 0.235, loud * loud2) * (0.62 + 0.62 * uEnergy) * (1.0 + 0.9 * lean);
    float middle = RADIUS + 0.028 * sin(a * 3.0 - t * 0.7 * way + k * 2.1) + 0.05 * lean;
    // Each ribbon turns around the circle. Seen from the side it is only a line.
    float twist = a * (1.5 + 0.5 * k) + t * (0.42 + 0.1 * k) * way + k * 1.3 + 0.7 * sin(a * 2.0 + t * 0.5 * way);
    // Half a turn later a ribbon looks the same, so there is no seam where the angle starts over.
    float facing = cos(twist), depth = facing < 0.0 ? -sin(twist) : sin(twist);
    float halfWidth = reach * abs(facing) + 0.0035;
    float s = (r - middle) / halfWidth;
    float soft = px / halfWidth;
    float inside = smoothstep(1.0 + soft, 1.0 - soft, abs(s));
    if (inside <= 0.0) continue;
    s = clamp(s, -1.0, 1.0);

    float across = (s * 0.5 + 0.5) * uThreads, pitch = uThreads * 0.5 * soft;
    float thread = 1.0 - smoothstep(0.0, max(0.13, pitch * 1.1), abs(fract(across) - 0.5));
    thread = mix(thread, 0.35, smoothstep(0.25, 0.6, pitch)); // Too fine to draw, so show their average.
    float edge = pow(abs(s), 7.0);
    float sheen = exp(-square((depth * way - 0.62) / 0.17)) * (0.55 + 0.45 * s);
    float near = 0.62 + 0.38 * depth * s;
    vec3 color = ramp(a / TAU + k * 0.075 + s * 0.06 + t * 0.03);
    light += inside * near * (color * (0.13 + 0.50 * thread + 0.75 * edge + 0.85 * sheen) + vec3(0.17) * sheen * (0.3 + thread));
  }

  float away = abs(r - RADIUS);
  vec3 around = ramp(a / TAU + 0.18 + t * 0.03);
  light += around * (0.26 * exp(-away * 15.0) + 0.10 * exp(-away * 5.5)) * (0.7 + 0.6 * uEnergy);
  // Thin waves leave the circle, like a signal being sent.
  for (int i = 0; i < 3; i++) {
    float out1 = fract(t * 0.16 + float(i) / 3.0);
    float ring = RADIUS + 0.10 + out1 * 0.24;
    light += around * exp(-square((r - ring) / (px * 1.1 + 0.0015))) * out1 * (1.0 - out1) * (0.5 + 1.3 * uEnergy) * (0.5 + 0.5 * sin(a * 2.0 + t * 0.6 + float(i) * 2.0));
  }

  vec3 color = 1.0 - exp(-max(light, 0.0) * 1.9);
  color *= smoothstep(1.0, 0.94, r);
  // The colour is already multiplied by alpha, so the wave glows on any background.
  result = vec4(color, max(color.r, max(color.g, color.b)));
}`

/** Each wave runs through five colours. They stand for the ways the AI can talk. */
export const WAVE_COLORS = {
  duonear: ['#ff4d9d', '#a24dff', '#2f7dff', '#22d3ee', '#ffb14d'],
  lembut: ['#ff4d94', '#ff7ab8', '#b86bff', '#ff8a78', '#ff5fa8'],
  formal: ['#2f8bff', '#5aaeff', '#4a63ff', '#7cc0ff', '#22b8e8'],
  kasar: ['#ff6a3d', '#ff3d5e', '#ffb02e', '#ff7a5c', '#ffd24a'],
  lebay: ['#ff3dbb', '#ffd23d', '#3df0a5', '#3db8ff', '#b43dff'],
} as const

export type WaveLook = keyof typeof WAVE_COLORS

export interface WaveFrame { time: number; energy: number; touch: [x: number, y: number, strength: number] }

export interface Wave {
  draw(frame: WaveFrame): void
  dispose(): void
}

const toRgb = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)

/** Returns null when the browser has no WebGL 2. */
export function createWave(canvas: HTMLCanvasElement, look: WaveLook, threads = 13): Wave | null {
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' })
  if (!gl) return null
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW) // One triangle covers everything.
  const corner = gl.getAttribLocation(program, 'corner')
  gl.enableVertexAttribArray(corner)
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)

  const at = (name: string) => gl.getUniformLocation(program, name)
  const size = at('uSize'), time = at('uTime'), energy = at('uEnergy'), touch = at('uTouch')
  gl.uniform3fv(at('uColors'), WAVE_COLORS[look].flatMap(toRgb))
  gl.uniform1f(at('uThreads'), threads)
  return {
    draw(frame) {
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(size, canvas.width, canvas.height)
      gl.uniform1f(time, frame.time)
      gl.uniform1f(energy, frame.energy)
      gl.uniform3f(touch, ...frame.touch)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  }
}
