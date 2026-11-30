// Busca sem se importar com acento ou maiúscula: "pao" acha "Pão".
export const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()

export const matches = (query: string, ...fields: string[]) => {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  const haystack = normalize(fields.join(' '))
  return words.every((word) => haystack.includes(word))
}
