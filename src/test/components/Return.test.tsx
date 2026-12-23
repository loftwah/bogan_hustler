import { configureStore } from '@reduxjs/toolkit'
import { render, fireEvent, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { expect, it, vi } from 'vitest'
// Match main.tsx. Market data imports the map's region list during startup.
import player from '../../store/playerSlice'
import events from '../../store/eventSlice'
import market from '../../store/marketSlice'
import App from '../../App'

vi.mock('../../components/AudioPlayer', () => ({ AudioPlayer: () => null }))

function mount() {
  const store = configureStore({ reducer: { player, events, market } })
  return render(
    <Provider store={store}>
      <App />
    </Provider>
  )
}

it('checks a day change across a fresh store and mount', () => {
  const random = vi.spyOn(Math, 'random').mockReturnValue(0.95)
  try {
    const game = mount()
    fireEvent.click(screen.getByRole('button', { name: 'Redfern' }))
    const saved = localStorage.getItem('boganHustler')
    expect(saved).toContain('"currentDay":2')
    game.unmount()
    mount()
    // Known reset. When restore ships, require the same snapshot here.
    expect(localStorage.getItem('boganHustler')).toContain('"currentDay":1')
  } finally {
    random.mockRestore()
    localStorage.clear()
  }
})
