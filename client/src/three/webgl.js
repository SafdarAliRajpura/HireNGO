// A WebGL check with no three.js import, so React components can decide between a 3D
// scene and its static fallback without pulling three into the main bundle.

let webglSupport

/** True when the browser can create a WebGL context. The result is cached. */
export function supportsWebGL() {
  if (webglSupport !== undefined) return webglSupport
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    webglSupport = Boolean(gl)
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    webglSupport = false
  }
  return webglSupport
}
