import { NoColorSpace, SRGBColorSpace, TextureLoader, type Texture } from 'three'

const loader = new TextureLoader()
const cache = new Map<string, Promise<Texture>>()

/**
 * Loads and configures a texture once per URL. Returns a stable promise so components can
 * suspend on it with React's `use()`. Anisotropy is clamped to the GPU's maximum by three.
 */
export function loadTexture(url: string, kind: 'color' | 'data'): Promise<Texture> {
  let promise = cache.get(url)
  if (!promise) {
    promise = loader.loadAsync(url).then((texture) => {
      texture.colorSpace = kind === 'color' ? SRGBColorSpace : NoColorSpace
      texture.anisotropy = 8
      return texture
    })
    cache.set(url, promise)
  }
  return promise
}
