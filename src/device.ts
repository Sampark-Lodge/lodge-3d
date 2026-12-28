export const touch = matchMedia('(pointer: coarse)').matches
/** Computers without a usable graphics chip draw in software: simpler paint, fewer pixels while moving, full sharpness once still. */
let software = false
export const weak = (() => {
  if (/[?&]look=full/.test(location.search)) { software = /[?&]small/.test(location.search); return false }
  if (/[?&]look=light/.test(location.search)) return true
  const g = document.createElement('canvas').getContext('webgl2')
  if (!g) return true
  const e = g.getExtension('WEBGL_debug_renderer_info'), name = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER))
  g.getExtension('WEBGL_lose_context')?.loseContext()
  return /swiftshader|basic render|llvmpipe|software/i.test(name)
})()
/** Full look with small buffers, for making pictures on a computer without a graphics chip: ?look=full&small */
export const small = software
