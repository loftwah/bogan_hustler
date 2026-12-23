import { expect, it } from 'vitest'
import { candidates, fresh } from '../../store/director'
import { triggerEvent, type EventOutcome } from '../../store/eventSlice'
import { initialState, adjustStatsFromEvent } from '../../store/playerSlice'
import { cast } from '../../store/mates'
import { encode, decode } from '../../store/save'
import { createGameStore } from '../../store/store'

it('offers two distinct problems per rank, including a route with no money or gear', () => {
  for (let tier = 0; tier < 6; tier++) {
    const choices = (geared: boolean) =>
      candidates(
        {
          ...initialState,
          cash: 0,
          testTier: tier,
          ...(geared
            ? { wheels: 2, inventorySpace: 20, marketIntel: 30, reputation: 40 }
            : {}),
        },
        fresh,
        [],
        0
      )
        .filter(row => row.weight && /^(gig|snag)-/.test(row.event.id))
        .map(row => row.event)
    const plain = choices(false)
    expect(plain.map(e => e.id)).toEqual(['snag-' + tier, 'gig-' + tier])
    for (const event of plain) {
      expect(event.choices).toHaveLength(2)
      for (const c of event.choices)
        expect((c.outcome as EventOutcome).cash).toBeGreaterThanOrEqual(0)
    }
    expect(choices(true)[0].choices).toHaveLength(3)
  }
})

for (const name of cast) {
  it(
    name +
      ' remembers the decision across a save and a promotion, then settles once',
    () => {
      const replies = new Set()
      for (const i of [0, 1]) {
        localStorage.clear()
        const game = createGameStore()
        const player = game.getState().player
        const start = candidates({ ...player, testTier: 2 }, fresh, [], 0).find(
          x => x.event.id === 'meet-' + name && x.weight
        )!
        game.dispatch(triggerEvent(start.event))
        game.dispatch(
          adjustStatsFromEvent(start.event.choices[i].outcome as EventOutcome)
        )
        expect(game.getState().events.activeEvent).toBeNull()
        const resumed = decode(encode(game.getState()))
        expect(resumed.player.mates?.[name]).toBe(
          i === 0 ? 'backed' : 'snubbed'
        )
        const rows = candidates(
          { ...resumed.player, testTier: 5 },
          fresh,
          [],
          0
        )
        const finish = rows.find(
          row => row.event.id === 'return-' + name && row.weight
        )!
        expect(rows.some(row => row.event.id === 'meet-' + name)).toBe(false)
        game.dispatch(triggerEvent(finish.event))
        expect(
          decode(encode(game.getState())).events.activeEvent?.description
        ).toBe(finish.event.description)
        replies.add(finish.event.description)
        game.dispatch(
          adjustStatsFromEvent(finish.event.choices[0].outcome as EventOutcome)
        )
        const done = decode(encode(game.getState()))
        expect(done.player.mates?.[name]).toBe('settled')
        expect(
          candidates(done.player, fresh, [], 0).some(row =>
            row.event.id.endsWith('-' + name)
          )
        ).toBe(false)
      }
      expect(replies.size).toBe(2)
    }
  )
}

it('reads pre-favour saves but rejects invented relationships', () => {
  localStorage.clear()
  const old = encode(createGameStore().getState())
  expect(decode(old).player.mates).toEqual({})
  expect(() =>
    decode(JSON.stringify({ ...JSON.parse(old), mates: { Dot: 'friend' } }))
  ).toThrow('Invalid favour')
})
