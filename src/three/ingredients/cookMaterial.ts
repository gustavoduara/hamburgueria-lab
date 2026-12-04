import { Color, MeshPhysicalMaterial, MeshStandardMaterial, type Texture } from 'three'

export type CookUniforms = {
  uCook: { value: number } // 0 = cru, 1 = pronto
  uMarks: { value: number } // 0 = sem marcas da chapa, 1 = marcas inteiras
  uRaw: { value: Color }
  uMarkMap: { value: Texture | null }
}

type Options = {
  map: Texture
  bumpMap?: Texture
  bumpScale?: number
  roughness: number
  roughnessMap?: Texture
  raw: string
  marks?: Texture
  juice?: number // verniz de suco por cima (só no modo completo)
}

// Material de comida que "cozinha": mistura a cor crua com a pronta e, se tiver máscara,
// escurece as marcas da grelha aos poucos. Tudo no shader, sem redesenhar texturas.
export function cookMaterial({ map, bumpMap, bumpScale = 1, roughness, roughnessMap, raw, marks, juice = 0 }: Options) {
  const uniforms: CookUniforms = {
    uCook: { value: 1 },
    uMarks: { value: marks ? 1 : 0 },
    uRaw: { value: new Color(raw) },
    uMarkMap: { value: marks ?? null },
  }
  const material = juice > 0
    ? new MeshPhysicalMaterial({ map, bumpMap, bumpScale, roughness, roughnessMap, clearcoat: juice, clearcoatRoughness: 0.42 })
    : new MeshStandardMaterial({ map, bumpMap, bumpScale, roughness, roughnessMap })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uCook;
uniform float uMarks;
uniform vec3 uRaw;
${marks ? 'uniform sampler2D uMarkMap;' : ''}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
float cookLum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
vec3 cookRaw = uRaw * mix(0.8, 1.15, clamp(cookLum * 4.0, 0.0, 1.0));
diffuseColor.rgb = mix(cookRaw, diffuseColor.rgb, uCook);
${
  marks
    ? `float cookMark = texture2D(uMarkMap, vMapUv).r * uMarks;
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.14, 0.08, 0.05), cookMark);`
    : ''
}`,
      )
  }
  material.customProgramCacheKey = () => `${marks ? 'cozinhar-marcas' : 'cozinhar'}-${juice > 0 ? 'suco' : 'seco'}`
  return { material, uniforms }
}
