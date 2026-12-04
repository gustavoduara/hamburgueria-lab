import { crumbField, crustField } from '../ingredients/bunTextures'
import { cheeseField } from '../ingredients/cheeseTextures'
import { baconField, breadingField, eggWhiteField } from '../ingredients/extraTextures'
import { meatFaceField, meatSideField } from '../ingredients/meatTextures'
import { lettuceField, pickleField, tomatoField } from '../ingredients/saladTextures'
import { woodField } from '../scene/kitchenTextures'
import type { SurfaceFn } from './fill'

// Receitas de superfície por nome. Uma função não passa de uma thread para outra, então o
// worker recebe só o nome e os parâmetros e monta a mesma conta do lado de lá.
export const recipes = {
  casca: crustField,
  miolo: crumbField,
  'carne-face': meatFaceField,
  'carne-lado': meatSideField,
  madeira: woodField,
  queijo: cheeseField,
  alface: lettuceField,
  tomate: tomatoField,
  picles: pickleField,
  bacon: baconField,
  'ovo-clara': eggWhiteField,
  empanado: breadingField,
} satisfies Record<string, (...args: never[]) => SurfaceFn>

export type RecipeName = keyof typeof recipes
export type RecipeArgs<N extends RecipeName> = Parameters<(typeof recipes)[N]>

export const recipeFn = (name: RecipeName, args: readonly unknown[]) => (recipes[name] as (...args: unknown[]) => SurfaceFn)(...args)
