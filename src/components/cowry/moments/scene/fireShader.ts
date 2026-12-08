import { seeded } from "@/components/cowry/moments/scene/sceneKit"

/**
 * Real-looking fire, drawn on the graphics card for The Story Fire (StoryFire.tsx).
 *
 * Fire is hot gas torn about by the air, which drawn shapes cannot do however they flicker.
 * Here several tongues rise from the logs, each bent and shredded by noise that is carried
 * upward, and coloured by how hot it is: pale yellow at the heart, orange, then red as it
 * cools at the tips. The colours are added to what is behind, so the fire lights the scene.
 *
 * The noise is worked out once, here, and handed over as a picture. Worked out in the shader
 * it looked the same, but some laptops took seconds to compile it and the arrival froze.
 */

const VERTEX = "attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }"

const FRAGMENT = `
precision highp float;
uniform vec2 uSize;
uniform float uTime;
uniform float uGrow;
uniform sampler2D uNoise;

// Smooth noise in red, the same noise with three finer layers on it in green (noisePicture).
float noise(vec2 p) { return texture2D(uNoise, p / 16.0).r; }
float fbm(vec2 p) { return texture2D(uNoise, p / 16.0).g; }

// The heat of one tongue, rooted at the origin, of height h and half-width w.
float tongue(vec2 p, float h, float w, float seed, float speed) {
  float y = p.y / h;
  float t = uTime * speed;
  float up = clamp(y, 0.0, 1.0);
  // It leans and whips, more the higher it goes.
  p.x += (noise(vec2(seed, y * 1.4 - t * 1.1)) - 0.5) * w * 1.7 * up;
  p.x += (noise(vec2(seed + 9.0, y * 3.6 - t * 2.1)) - 0.5) * w * 0.9 * up;
  // Turbulence carried upward, stretched into streaks.
  vec2 q = vec2(p.x * 5.0 + seed * 3.1, p.y * 2.3 - t * 1.55);
  float a = fbm(q);
  float b = fbm(q * 1.35 + vec2(a * 1.7, a * 1.1 - t * 0.6));
  float wide = w * (0.7 + 0.7 * smoothstep(0.0, 0.2, y)) * pow(1.0 - up, 0.8);
  float edge = 1.0 - abs(p.x) / max(wide, 0.002);
  float heat = edge * 0.9 + (b - 0.5) * (0.9 + 2.5 * up) - up * 0.26;
  return clamp(heat, 0.0, 1.0) * smoothstep(-0.06, 0.06, y) * (1.0 - smoothstep(0.86, 1.05, y));
}

void main() {
  vec2 p = vec2((gl_FragCoord.x - 0.5 * uSize.x) / uSize.y, gl_FragCoord.y / uSize.y) * 1.25 - vec2(0.0, 0.06);
  float breath = 0.92 + 0.16 * noise(vec2(uTime * 1.3, 3.0));
  float h = uGrow * breath;

  // Summed as light through light, so the tongues melt into one fire.
  float cool = 1.0;
  cool *= 1.0 - 0.92 * tongue(p, 1.0 * h, 0.21, 1.0, 1.0);
  cool *= 1.0 - 0.85 * tongue(p - vec2(-0.11, 0.0), 0.72 * h, 0.15, 2.7, 1.15);
  cool *= 1.0 - 0.85 * tongue(p - vec2(0.12, 0.0), 0.64 * h, 0.15, 4.3, 1.22);
  cool *= 1.0 - 0.75 * tongue(p - vec2(-0.22, 0.0), 0.38 * h, 0.11, 6.1, 1.4);
  cool *= 1.0 - 0.75 * tongue(p - vec2(0.23, 0.0), 0.34 * h, 0.11, 8.9, 1.45);
  float heat = 1.0 - cool;

  // Brighter veins running up through it, and gaps the dark shows through.
  float vein = fbm(vec2(p.x * 8.0 + fbm(p * 4.0 - vec2(0.0, uTime)) * 1.6, p.y * 2.8 - uTime * 2.1));
  float lit = heat * (0.3 + 1.0 * vein);
  float temp = clamp(lit * 1.18 - p.y * 0.16, 0.0, 1.2);
  float body = smoothstep(0.05, 0.5, heat) * (0.55 + 0.6 * vein);

  vec3 c = mix(vec3(0.50, 0.05, 0.004), vec3(0.98, 0.27, 0.02), smoothstep(0.06, 0.36, temp));
  c = mix(c, vec3(1.0, 0.56, 0.10), smoothstep(0.32, 0.64, temp));
  c = mix(c, vec3(1.0, 0.86, 0.48), smoothstep(0.62, 0.98, temp));
  vec3 colour = c * body * (0.85 + 0.45 * lit);

  // The air round it glows.
  vec2 g = vec2(p.x * 2.0, (p.y - 0.28 * h) * 1.5);
  colour += vec3(1.0, 0.36, 0.07) * exp(-dot(g, g) * 4.0) * 0.2 * uGrow * breath;

  // Nothing is ever cut off by the edge of the canvas.
  vec2 e = gl_FragCoord.xy / uSize;
  float fade = smoothstep(0.0, 0.14, e.x) * smoothstep(0.0, 0.14, 1.0 - e.x) * smoothstep(0.0, 0.1, 1.0 - e.y) * smoothstep(0.0, 0.03, e.y);
  gl_FragColor = vec4(colour * fade, clamp(body, 0.0, 1.0) * 0.7 * fade);
}`

/** The noise: 16 cells across, repeating at its edges. */
const CELLS = 16
const NOISE_SIZE = 256

function noisePicture(): Uint8Array {
  const random = seeded(97)
  const layers = [1, 2, 4, 8].map((finer) => {
    const cells = CELLS * finer
    return { cells, values: Float32Array.from({ length: cells * cells }, random) }
  })
  const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
  const at = ({ cells, values }: (typeof layers)[number], x: number, y: number) => {
    const cx = Math.floor(x * cells)
    const cy = Math.floor(y * cells)
    const fx = ease(x * cells - cx)
    const fy = ease(y * cells - cy)
    const value = (dx: number, dy: number) => values[((cy + dy) % cells) * cells + ((cx + dx) % cells)]
    return (value(0, 0) * (1 - fx) + value(1, 0) * fx) * (1 - fy) + (value(0, 1) * (1 - fx) + value(1, 1) * fx) * fy
  }
  const pixels = new Uint8Array(NOISE_SIZE * NOISE_SIZE * 4)
  for (let i = 0; i < NOISE_SIZE * NOISE_SIZE; i++) {
    const x = (i % NOISE_SIZE) / NOISE_SIZE
    const y = Math.floor(i / NOISE_SIZE) / NOISE_SIZE
    const each = layers.map((layer) => at(layer, x, y))
    pixels[i * 4] = each[0] * 255
    pixels[i * 4 + 1] = (each[0] * 0.5 + each[1] * 0.25 + each[2] * 0.125 + each[3] * 0.0625) * 255
    pixels[i * 4 + 3] = 255
  }
  return pixels
}

/** Seconds the fire takes to catch, and the moment a still frame is taken from. */
const CATCH_S = 1.5
const STILL_AT_S = 4.4

/**
 * Light the fire in a canvas. Returns how to put it out. `onFail` is called where the browser
 * cannot draw it (no WebGL), so the caller can show drawn flames instead.
 */
export function lightFire(canvas: HTMLCanvasElement, still: boolean, onFail: () => void): () => void {
  const nothing = () => {}
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: still })
  if (!gl) {
    onFail()
    return nothing
  }

  const program = gl.createProgram()
  const sources = [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const
  for (const [type, source] of sources) {
    const shader = gl.createShader(type)
    if (!shader) continue
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)

  /** Set the fire up once its program is ready: how to draw it at a moment, or null if it failed. */
  const prepare = () => {
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
    gl.useProgram(program)

    // One triangle that covers the canvas.
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const corner = gl.getAttribLocation(program, "a")
    gl.enableVertexAttribArray(corner)
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)

    // Texture 0, which is what the shader reads unless told otherwise.
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, NOISE_SIZE, NOISE_SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, noisePicture())
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)

    const time = gl.getUniformLocation(program, "uTime")
    const grow = gl.getUniformLocation(program, "uGrow")
    gl.uniform2f(gl.getUniformLocation(program, "uSize"), canvas.width, canvas.height)

    return (seconds: number) => {
      const caught = Math.min(1, seconds / CATCH_S)
      gl.uniform1f(time, seconds)
      gl.uniform1f(grow, 0.22 + 0.78 * (1 - (1 - caught) ** 3))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
  }

  if (still) {
    const draw = prepare()
    if (draw) draw(STILL_AT_S)
    else onFail()
    return nothing
  }

  // Compiling can take a moment, so where the browser can do it in the background the fire
  // waits for it and catches a little later, rather than holding up everything else.
  const background = gl.getExtension("KHR_parallel_shader_compile")
  let draw: ReturnType<typeof prepare> = null
  let start = 0
  let frame = 0
  const tick = (now: number) => {
    if (!draw && (!background || gl.getProgramParameter(program, background.COMPLETION_STATUS_KHR))) {
      draw = prepare()
      start = now
      if (!draw) {
        onFail()
        return
      }
    }
    draw?.((now - start) / 1000)
    frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
  return () => cancelAnimationFrame(frame)
}
