import { lazy, Suspense } from 'react'
import { Route, Router, Switch } from 'wouter'
import Layout from './components/Layout'
import PageFallback from './components/PageFallback'
import HomePage from './pages/HomePage'
import NotFoundPage from './pages/NotFoundPage'
import { hashHrefs, useCleanHashLocation } from './lib/hashLocation'

// Cada página além da inicial vira um arquivo separado, baixado só quando for aberta.
const BuilderPage = lazy(() => import('./pages/BuilderPage'))

// Rotas com # (ex.: #/montar) funcionam em qualquer hospedagem estática, sem servidor.
export default function App() {
  return (
    <Router hook={useCleanHashLocation} hrefs={hashHrefs}>
      <Layout>
        <Suspense fallback={<PageFallback />}>
          <Switch>
            <Route path="/" component={HomePage} />
            <Route path="/montar" component={BuilderPage} />
            <Route component={NotFoundPage} />
          </Switch>
        </Suspense>
      </Layout>
    </Router>
  )
}
