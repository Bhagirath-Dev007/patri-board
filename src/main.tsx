import { StrictMode, Suspense, lazy, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'

const Home = lazy(() => import('./home/Home.tsx'))
const App = lazy(() => import('./App.tsx'))

// Share links from before the landing page existed point at "/".
if (location.pathname === '/' && location.hash.startsWith('#b=')) history.replaceState(null, '', `/board${location.hash}`)

function Root() {
  const [path, setPath] = useState(location.pathname)
  useEffect(() => {
    const sync = () => setPath(location.pathname)
    addEventListener('popstate', sync)
    return () => removeEventListener('popstate', sync)
  }, [])
  const go = (to: string) => {
    history.pushState(null, '', to)
    setPath(to)
    scrollTo(0, 0)
  }
  return <Suspense>{path === '/board' ? <App onHome={() => go('/')} /> : <Home onOpen={() => go('/board')} />}</Suspense>
}

createRoot(document.getElementById('root')!).render(<StrictMode><Root /></StrictMode>)
