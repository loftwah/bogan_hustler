import { TripHeader } from './components/TripHeader'
import { encode, key } from './store/save'
import { useState, useEffect } from 'react'
import { useSelector, useStore } from 'react-redux'
import { RootState } from './store/store'
import MapScreen from './components/MapScreen'
import MarketScreen from './components/MarketScreen'
import LoanScreen from './components/LoanScreen'
import UpgradesScreen from './components/UpgradesScreen'
import EventPopup from './components/EventPopup'
import FloatingInventory from './components/FloatingInventory'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faMap,
  faStore,
  faLandmark,
  faBolt,
  faLink,
} from '@fortawesome/free-solid-svg-icons'
import { faGithub, faXTwitter } from '@fortawesome/free-brands-svg-icons'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { MetaTags } from './components/MetaTags'

// Import the DebugPanel component
import { RunReceipt } from './components/RunReceipt'
import DebugPanel from './components/DebugPanel'

type Screen = 'map' | 'market' | 'loan' | 'upgrades'

function App() {
  const [bag, setBag] = useState(false)
  const player = useSelector((s: RootState) => s.player)
  const { currentDay, maxDays } = player
  const game = useStore<RootState>()
  const [currentScreen, setCurrentScreen] = useState<Screen>(
    'freshRun' in game && game.freshRun === true ? 'market' : 'map'
  )
  const [unreadable, setUnreadable] = useState(
    'unreadable' in game && game.unreadable === true
  )
  const [saveFailed, setSaveFailed] = useState(false)
  const encounter = useSelector((s: RootState) => s.events.activeEvent)
  function openScreen(screen: Screen) {
    setBag(false)
    setCurrentScreen(screen)
    const root = document.getElementById('root')
    if (root) root.scrollTop = 0
    document.querySelector('.trip details')?.removeAttribute('open')
  }
  const [showTips, setShowTips] = useState(currentDay === 1)
  // Add debug mode detection
  const isDebugMode = window.location.search.includes('debug=true')

  useEffect(() => {
    if (unreadable || isDebugMode) return
    function save() {
      try {
        localStorage.setItem(key, encode(game.getState()))
        setSaveFailed(false)
      } catch {
        setSaveFailed(true)
      }
    }
    save()
    return game.subscribe(save)
  }, [game, unreadable, isDebugMode])

  useEffect(() => {
    document.documentElement.setAttribute('data-user-interacted', 'true')
  }, [])

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (
        encounter ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.repeat ||
        e.target instanceof HTMLInputElement
      )
        return
      if (e.key === 'i' || e.key === 'I') {
        document.querySelector('.trip details')?.removeAttribute('open')
        setBag(open => !open)
      }
      if (e.key === 'Escape') {
        setBag(false)
        document.querySelector('.trip details')?.removeAttribute('open')
      }
      if (e.key === 'm' || e.key === 'M') {
        openScreen('market')
      }
      // Add more shortcuts as needed
    }

    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [encounter])

  if (unreadable)
    return (
      <main className="card m-4">
        <h1>Can’t open this run</h1>
        <p>
          Your old save hasn’t been replaced. You can reload to try again or
          start a new run.
        </p>
        <button
          className="btn btn-primary"
          onClick={() => setUnreadable(false)}
        >
          Replace save with a new run
        </button>
      </main>
    )

  if (currentDay > maxDays) {
    return (
      <div className="min-h-screen bg-background p-4 flex flex-col items-center justify-center">
        <h1 className="text-2xl sm:text-4xl font-bold text-primary mb-4">
          Game Over, Mate!
        </h1>
        <RunReceipt />
        {saveFailed && <p>Storage unavailable. Try again before leaving.</p>}
        <button
          onClick={() => {
            try {
              if (!isDebugMode) localStorage.removeItem(key)
              window.location.reload()
            } catch {
              setSaveFailed(true)
            }
          }}
          className="btn btn-primary"
        >
          Play Again
        </button>
      </div>
    )
  }

  return (
    <>
      <MetaTags />
      <div className="min-h-screen bg-background">
        <div className="road mx-auto">
          <div inert={!!encounter}>
            <TripHeader closeBag={() => setBag(false)} />
            {saveFailed && (
              <p role="alert">Couldn’t save this run. Keep the page open.</p>
            )}
            {isDebugMode && <p>Debug session · saving paused</p>}
            <main>
              {showTips && currentScreen === 'map' && (
                <div className="welcome">
                  <p>
                    Buy at the market. Travel takes a day. Sell where the price
                    is higher.
                  </p>
                  <button onClick={() => setShowTips(false)}>Got it</button>
                </div>
              )}
              {currentScreen === 'map' && <MapScreen />}
              {currentScreen === 'market' && <MarketScreen />}
              {currentScreen === 'loan' && <LoanScreen />}
              {currentScreen === 'upgrades' && <UpgradesScreen />}
            </main>

            {/* Add Footer */}
            <footer className="text-center mb-24 text-sm text-text/70 space-y-4">
              <p>Made with ❤️ in Australia</p>
              <div className="flex justify-center gap-4">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-surface/50 rounded-full hover:bg-surface/80 transition-colors">
                  <FontAwesomeIcon icon={faGithub} />
                  <a
                    href="https://github.com/loftwah/bogan_hustler"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:text-primary/80"
                  >
                    Open Source on GitHub
                  </a>
                </div>
                <a
                  href="https://x.com/loftwah"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-surface/50 rounded-full hover:bg-surface/80 transition-colors text-primary hover:text-primary/80"
                >
                  <FontAwesomeIcon icon={faXTwitter} />
                  @loftwah
                </a>
                <a
                  href="https://linkarooie.com/loftwah"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-surface/50 rounded-full hover:bg-surface/80 transition-colors text-primary hover:text-primary/80"
                >
                  <FontAwesomeIcon icon={faLink} />
                  More Links
                </a>
              </div>
            </footer>

            {/* Fixed Bottom Nav */}
            <nav className="dock">
              <div className="grid grid-cols-5">
                {[
                  { id: 'map', icon: faMap, label: 'Map' },
                  { id: 'market', icon: faStore, label: 'Market' },
                  { id: 'loan', icon: faLandmark, label: 'Loan' },
                  { id: 'upgrades', icon: faBolt, label: 'Upgrades' },
                ].map(screen => (
                  <button
                    key={screen.id}
                    aria-label={screen.label}
                    aria-current={
                      currentScreen === screen.id ? 'page' : undefined
                    }
                    onClick={() => openScreen(screen.id as Screen)}
                  >
                    <FontAwesomeIcon icon={screen.icon} />
                    <span>
                      {screen.id === 'upgrades' ? 'Gear' : screen.label}
                    </span>
                  </button>
                ))}
                <FloatingInventory
                  isOpen={bag}
                  toggleInventory={() => {
                    document
                      .querySelector('.trip details')
                      ?.removeAttribute('open')
                    setBag(!bag)
                  }}
                />
              </div>
            </nav>
          </div>
          <EventPopup />

          {/* Add the debug panel but only show it in debug mode */}
          {isDebugMode && <DebugPanel />}
        </div>
        <ToastContainer
          position="bottom-left"
          autoClose={3000}
          hideProgressBar={false}
          newestOnTop
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
          theme="dark"
        />
      </div>
    </>
  )
}

export default App
