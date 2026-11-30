import { useHashLocation } from 'wouter/use-hash-location'

// Igual ao endereço com # do wouter, mas ignora parâmetros escritos depois da rota
// (ex.: #/montar?fps), que servem só para testes e não podem quebrar a página.
export function useCleanHashLocation(): ReturnType<typeof useHashLocation> {
  const [location, navigate] = useHashLocation()
  return [location.split('?')[0] || '/', navigate]
}

// Os links precisam do # na frente para abrir a rota certa.
export const hashHrefs = (href: string) => `#${href}`
