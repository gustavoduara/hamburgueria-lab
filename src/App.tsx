import { Route, Router, Switch } from 'wouter'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import NotFoundPage from './pages/NotFoundPage'
import { hashHrefs, useCleanHashLocation } from './lib/hashLocation'

// Rotas com # (ex.: #/montar) funcionam em qualquer hospedagem estática, sem servidor.
export default function App() {
  return (
    <Router hook={useCleanHashLocation} hrefs={hashHrefs}>
      <Layout>
        <Switch>
          <Route path="/" component={HomePage} />
          <Route component={NotFoundPage} />
        </Switch>
      </Layout>
    </Router>
  )
}
