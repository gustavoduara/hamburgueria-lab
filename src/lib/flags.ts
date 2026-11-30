// Opções de teste escritas no endereço, como ?fps, ?sem3d ou ?leve.
// Valem antes ou depois da rota: /?fps#/montar e /#/montar?fps funcionam igual.
export function flag(name: string): string | null {
  const match = new RegExp(`[?&]${name}(?:=([^&#]*))?(?=[&#]|$)`).exec(window.location.href)
  if (!match) return null
  return match[1] ?? ''
}

export const hasFlag = (name: string) => flag(name) !== null
