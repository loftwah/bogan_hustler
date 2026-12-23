import { createGameStore } from '../../store/store'
import { render, fireEvent, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { expect, it, vi } from 'vitest'
import App from '../../App'

vi.mock('../../components/AudioPlayer', () => ({ AudioPlayer: () => null }))

function mount() {
  const store = createGameStore()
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
    expect(screen.getByRole('button', { name: 'Market' })).toHaveAttribute(
      'aria-current',
      'page'
    )
    fireEvent.click(screen.getByRole('button', { name: 'Map' }))
    fireEvent.click(screen.getByRole('button', { name: 'Redfern' }))
    const saved = localStorage.getItem('boganHustler')
    expect(saved).toContain('"currentDay":2')
    game.unmount()
    mount()
    expect(screen.getByRole('button', { name: 'Map' })).toHaveAttribute(
      'aria-current',
      'page'
    )
    expect(screen.getByText('Redfern', { selector: 'h1' })).toBeInTheDocument()
    expect(localStorage.getItem('boganHustler')).toContain('"currentDay":2')
  } finally {
    random.mockRestore()
    localStorage.clear()
  }
})
