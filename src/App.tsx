import { lazy, Suspense } from 'react'
import { Route, Router, Switch } from 'wouter'
import Layout from './components/Layout'
import PageFallback from './components/PageFallback'
import { LoadingHold } from './components/LoadingScreen'
import HomePage from './pages/HomePage'
import NotFoundPage from './pages/NotFoundPage'
import { hashHrefs, useCleanHashLocation } from './lib/hashLocation'

// Cada página além da inicial vira um arquivo separado, baixado só quando for aberta.
const BuilderPage = lazy(() => import('./pages/BuilderPage'))
const StorePage = lazy(() => import('./pages/StorePage'))
const ProductPage = lazy(() => import('./pages/ProductPage'))
const BurgerPage = lazy(() => import('./pages/BurgerPage'))
const BagPage = lazy(() => import('./pages/BagPage'))
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'))
const ConfirmationPage = lazy(() => import('./pages/ConfirmationPage'))

// Rotas com # (ex.: #/montar) funcionam em qualquer hospedagem estática, sem servidor.
export default function App() {
  return (
    <Router hook={useCleanHashLocation} hrefs={hashHrefs}>
      <Layout>
        <Suspense
          fallback={
            <>
              <PageFallback />
              <LoadingHold />
            </>
          }
        >
          <Switch>
            <Route path="/" component={HomePage} />
            <Route path="/montar/:base?" component={BuilderPage} />
            <Route path="/burger/:id" component={BurgerPage} />
            <Route path="/restaurante" component={StorePage} />
            <Route path="/produto/:id" component={ProductPage} />
            <Route path="/sacola" component={BagPage} />
            <Route path="/finalizar" component={CheckoutPage} />
            <Route path="/pedido" component={ConfirmationPage} />
            <Route component={NotFoundPage} />
          </Switch>
        </Suspense>
      </Layout>
    </Router>
  )
}
