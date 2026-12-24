import { createGameStore } from '../../store/store'
import { render, fireEvent, screen, within } from '@testing-library/react'
import { Provider } from 'react-redux'
import { expect, it, vi, afterEach } from 'vitest'
import App from '../../App'

vi.mock('../../components/AudioPlayer', () => ({ AudioPlayer: () => null }))
afterEach(() => localStorage.clear())

it('keeps bag, shortcuts and active route in sync', () => {
  render(
    <Provider store={createGameStore()}>
      <App />
    </Provider>
  )
  fireEvent.keyDown(window, { key: 'i' })
  expect(screen.getByText('Your inventory is empty')).toBeVisible()
  fireEvent.keyDown(window, { key: 'm' })
  expect(screen.queryByText('Your inventory is empty')).toBeNull()
  expect(screen.getByRole('button', { name: 'Market' })).toHaveAttribute(
    'aria-current',
    'page'
  )
  fireEvent.click(screen.getByText('Run info'))
  expect(screen.getByText(/Net worth/)).toBeVisible()
  fireEvent.keyDown(window, { key: 'Escape' })
  expect(screen.getByText(/Net worth/)).not.toBeVisible()
})

it('filters to owned stock and clears after selling the last unit', () => {
  const store = createGameStore()
  render(
    <Provider store={store}>
      <App />
    </Provider>
  )
  fireEvent.click(screen.getByRole('button', { name: 'Market' }))
  const rows = () => screen.queryAllByRole('article')
  const total = rows().length
  expect(total).toBeGreaterThan(1)
  fireEvent.click(within(rows()[total - 1]).getByText('Buy 1'))
  expect(screen.getByText('Bag 1/10')).toBeVisible()
  fireEvent.click(screen.getByText(/In my bag/))
  expect(rows()).toHaveLength(1)
  fireEvent.click(screen.getByText(/Sell all/))
  expect(rows()).toHaveLength(0)
  expect(store.getState().player.cash).toBe(1000)
  fireEvent.click(screen.getByRole('button', { name: /All quotes/ }))
  expect(rows()).toHaveLength(total)
})

it('filters freight routes without taking a day or revealing a quote', () => {
  const store = createGameStore()
  render(
    <Provider store={store}>
      <App />
    </Provider>
  )
  fireEvent.click(screen.getByRole('button', { name: 'Map' }))
  const before = store.getState()
  fireEvent.click(screen.getByRole('button', { name: /Long haul/ }))
  expect(screen.queryByRole('button', { name: 'Redfern' })).toBeNull()
  expect(screen.getByRole('button', { name: 'Richmond' })).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Byron Bay' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'All stops' }))
  expect(screen.getByRole('button', { name: 'Redfern' })).toBeVisible()
  expect(store.getState()).toBe(before)
})
