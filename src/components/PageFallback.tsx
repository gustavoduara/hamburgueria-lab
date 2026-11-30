import { LogoMark } from '../brand/Logo'

// Enquanto o arquivo da página chega pela rede.
export default function PageFallback() {
  return (
    <div className="page-fallback" role="status">
      <LogoMark size={64} />
      <span className="sr-only">Carregando a página</span>
    </div>
  )
}
