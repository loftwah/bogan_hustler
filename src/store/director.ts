import type { EnhancedEvent } from './eventSlice'
import type { PlayerState } from './playerSlice'
import { localStories } from './mates'
import { rank } from './progression'

export type Family =
  'Opportunity' | 'Bullshit' | 'Threat' | 'Character' | 'Market' | 'Progression'
export interface History {
  last?: Family
  quiet: number
  days: Record<string, number>
  tier: number
}
export const fresh: History = { quiet: 0, days: {}, tier: 0 }
export const weights: Record<Family, number> = {
  Opportunity: 24,
  Bullshit: 17,
  Threat: 6,
  Character: 12,
  Market: 15,
  Progression: 70,
}

export function candidates(
  p: PlayerState,
  history: History,
  events: EnhancedEvent[],
  risk: number
) {
  const tier = rank(p).index
  const gear = p.wheels ?? 0
  const heat = p.heat ?? 0
  const stock = p.inventory.reduce((n, x) => n + x.quantity, 0)
  const names = [
    'The school fête',
    'The footy club',
    'The whole suburb',
    'Three councils',
    'The state fair',
    'The national pie awards',
  ]
  const prize = 90 + 70 * tier
  function choice(
    text: string,
    cash: number,
    reputation: number,
    heat: number
  ) {
    return { text, outcome: { cash, reputation, heat } }
  }
  function scene(
    id: string,
    description: string,
    choices: EnhancedEvent['choices'],
    cooldown = 3
  ): EnhancedEvent {
    return {
      id,
      description,
      choices,
      cooldown,
      repeatable: true,
      conditions: {},
    }
  }
  const local: [Family, EnhancedEvent, number][] = [
    [
      'Opportunity',
      scene(
        'shift',
        p.debt > 0
          ? 'The pie shop needs someone for the graveyard shift. Your loan statement is still warm.'
          : 'The local bakery has 300 pies and no one to yell out the numbers.',
        [
          choice('Take the shift', prize, 1, 4),
          choice('Give a mate the shift', 0, 4, -6),
          ...(gear
            ? [choice('Do the paper round on the way', prize + 80, 2, 6)]
            : []),
        ],
        2
      ),
      p.debt > 0 ? 1.5 : 1,
    ],
    [
      'Bullshit',
      scene(
        'awning',
        'Kev’s tied his gazebo to your belt. Here comes the southerly.',
        [
          choice('Hold on for the photo', 45, 2, 8),
          choice('Untie it and head home', 0, 0, -10),
        ]
      ),
      1,
    ],
    [
      'Character',
      scene(
        'kev',
        history.days.kev
          ? 'Kev’s back. He’s framed the receipt for the missing raffle ham.'
          : 'Kev needs a witness. The meat raffle ham has gone missing and the dog looks expensive.',
        [
          choice('Back Kev at the AGM', 0, 5, 8),
          choice('Take the dog for a walk', 60, 1, -5),
        ],
        5
      ),
      p.reputation >= 10 ? 2 : 1,
    ],
    [
      'Market',
      scene(
        'packup',
        'Last call at the market. The stallholders will pay for a hand packing up.',
        [
          choice('Stack the chairs', prize, 1, 3),
          choice('Take the long way home', 0, 0, -12),
          ...(p.inventorySpace >= 20
            ? [choice('Bring the milk crate', prize + 100, 3, 4)]
            : []),
        ],
        2
      ),
      stock ? 1.5 : 1,
    ],
    [
      'Progression',
      scene(
        'promotion' + tier,
        names[tier] +
          ' wants you to cut the ribbon. They’ve given you safety scissors.',
        [
          choice('Give a speech', prize, 4, 12),
          choice('Let Kev have the spotlight', 0, 6, -8),
        ]
      ),
      tier > history.tier ? 1 : 0,
    ],
    [
      'Bullshit',
      scene(
        'service',
        'Your van’s making a noise the mechanic describes as “a whole weekend”.',
        [
          choice('Pay for a service', -100, 1, -8),
          choice('Push it to the oval', 0, -1, 5),
        ]
      ),
      gear >= 2 ? 1 : 0,
    ],
    [
      'Threat',
      scene(
        'audit',
        tier >= 4
          ? 'An entire TV crew wants to know why your pie empire owns a single plastic fork.'
          : 'The committee wants to know who parked across the cake stall.',
        [
          choice('Apologise on the record', 0, -2, -14),
          choice('Hire Kev as spokesman', -prize, 4, 10),
        ]
      ),
      tier >= 2 || heat >= 35 ? 1 : 0,
    ],
    [
      'Opportunity',
      scene(
        'tour',
        'Six country shows have booked the same novelty cheque for Saturday.',
        [
          choice('Organise a relay', prize * 2, 4, 12),
          choice('Print five copies', prize, 2, -5),
        ]
      ),
      tier >= 3 ? 1 : 0,
    ],
  ]
  const pool: [Family, EnhancedEvent, number][] = [
    ...events.map((event): [Family, EnhancedEvent, number] => {
      const character = [
        'junkie_story',
        'underbelly_meeting',
        'kings_cross_incident',
      ].includes(event.id)
      return [
        character ? 'Character' : 'Threat',
        event,
        character ? 1 : tier >= 2 || heat >= 40 ? 0.55 : 0.08,
      ]
    }),
    ...local,
    ...localStories(p, tier),
  ]
  return pool.map(([family, event, factor]) => {
    const c = event.conditions
    const last = history.days[event.id]
    const blocked = !factor
      ? 'locked'
      : history.last === family
        ? 'last family'
        : last !== undefined &&
            (!event.repeatable || p.currentDay - last < (event.cooldown ?? 1))
          ? 'cooldown'
          : c.location && !c.location.includes(p.location)
            ? 'location'
            : c.mature && !p.adultMode
              ? 'family mode'
              : p.reputation < (c.minReputation ?? -100) ||
                  p.reputation > (c.maxReputation ?? 100)
                ? 'Cred'
                : history.quiet >= 3 &&
                    !['Opportunity', 'Market', 'Progression'].includes(family)
                  ? 'quiet streak'
                  : ''
    const danger = 1 + tier * 0.45 + heat / 18 + risk + stock / 20
    const weight = blocked
      ? 0
      : weights[family] *
        factor *
        (c.chance === undefined ? 1 : c.chance / 0.25) *
        (family === 'Threat' ? danger : 1)
    return { family, event, weight, blocked }
  })
}

export function direct(
  p: PlayerState,
  history: History,
  events: EnhancedEvent[],
  risk: number,
  random = Math.random
) {
  const table = candidates(p, history, events, risk)
  const chance =
    history.quiet >= 3
      ? 1
      : Math.min(
          0.72,
          0.32 + rank(p).index * 0.018 + risk * 0.08 + (p.heat ?? 0) / 750
        )
  const total = table.reduce((n, x) => n + x.weight, 0)
  let selected
  if (random() < chance && total > 0) {
    let n = random() * total
    selected = table.find(row => (n -= row.weight) < 0)
  }
  const trace = table.map(x =>
    [x.event.id, x.family, x.blocked || Number(x.weight.toFixed(2))].join(' · ')
  )
  if (!selected)
    return {
      event: null,
      history: { ...history, quiet: history.quiet + 1 },
      trace,
      chance,
    }
  const { family, event } = selected
  return {
    event: {
      ...event,
      description: event.description.replace('%location%', p.location),
    },
    history: {
      last: family,
      quiet: 0,
      days: { ...history.days, [event.id]: p.currentDay },
      tier: family === 'Progression' ? rank(p).index : history.tier,
    },
    trace,
    chance,
  }
}
