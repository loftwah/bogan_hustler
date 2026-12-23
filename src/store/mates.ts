import type { PlayerState } from './playerSlice'
import type { EnhancedEvent, EventChoice } from './eventSlice'
import type { Family } from './director'

export const cast = ['Dot', 'Woz', 'Bev'] as const
export type Mate = (typeof cast)[number]
type Bond = 'backed' | 'snubbed' | 'settled'
export type Friend = { name: Mate; state: Bond }
export type Mates = Partial<Record<Mate, Bond>>

export function readMates(value: unknown): Mates {
  if (value === undefined) return {}
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw Error('Invalid mates')
  const mates: Mates = {}
  for (const name of cast) {
    const bond = (value as Mates)[name]
    if (bond === undefined) continue
    if (bond !== 'backed' && bond !== 'snubbed' && bond !== 'settled')
      throw Error('Invalid favour')
    mates[name] = bond
  }
  return mates
}

type Row = [Family, EnhancedEvent, number]
function offer(
  text: string,
  cash: number,
  reputation: number,
  heat: number,
  friend?: Friend
): EventChoice {
  return { text, outcome: { cash, reputation, heat, friend } }
}
function scene(
  id: string,
  description: string,
  choices: EventChoice[]
): EnhancedEvent {
  return { id, description, choices, conditions: {}, repeatable: false }
}

// The first choice buys a favour. Taking the quick money changes the
// return visit, even when the player has moved up a tier in the meantime.
const stories = [
  [
    'Dot',
    'Dot’s selling raffle tickets for a wheelbarrow full of groceries. The wheelbarrow’s just gone home on the bus.',
    'Mind the tins at the stop',
    'Sell the bus timetable',
    'Dot found the barrow at the depot. She’s saved you a run on her delivery round.',
    'Dot bought your timetable. It was for trains. She’s put you on trolley duty.',
    'Cover the morning round',
    'Return every trolley',
  ],
  [
    'Woz',
    'Woz has booked a sausage sizzle outside the hardware shop. He’s brought six kilos of onions and a sandwich press.',
    'Lend him the hotplate',
    'Hire out the extension lead',
    'Woz has named a sausage after you. He needs someone to cut the ribbon. It’s a very long sausage.',
    'Woz has deducted the cost of your extension lead from your appearance fee. He still needs a mascot.',
    'Open the new stand',
    'Put on the mustard suit',
  ],
  [
    'Bev',
    'Bev’s recording the local footy scores for radio. A cockatoo’s learnt the sponsor read and won’t let her finish.',
    'Read scores in the car',
    'Sell the bird a sponsorship',
    'Bev saved you a spot on drive time. The cockatoo’s on a strict seven-second delay.',
    'Bev’s still playing your sponsor read. The bird gets royalties. You get the graveyard shift.',
    'Call the derby',
    'Read the tide times',
  ],
] as const

export function localStories(p: PlayerState, tier: number): Row[] {
  const rows: Row[] = []
  for (const [
    i,
    [name, opening, help, earn, thanks, grudge, gig, duty],
  ] of stories.entries()) {
    const bond = p.mates?.[name]
    if (bond === 'settled') continue
    if (!bond) {
      rows.push([
        'Character',
        scene('meet-' + name, opening, [
          offer(help, 0, 4, -3, { name, state: 'backed' }),
          offer(earn, 165, -1, 6, { name, state: 'snubbed' }),
        ]),
        tier >= i ? 1.8 : 0,
      ])
    } else {
      const backed = bond === 'backed'
      const finish: Friend = { name, state: 'settled' }
      rows.push([
        'Opportunity',
        scene('return-' + name, backed ? thanks : grudge, [
          offer(backed ? gig : duty, backed ? 380 : 95, 2, 8, finish),
          offer('Give the job to a mate', 0, backed ? 6 : 3, -14, finish),
        ]),
        3,
      ])
    }
  }

  const fee = 80 + 90 * tier
  const trouble = [
    [
      'A trolley’s eaten your last gold coin. A queue has formed to offer advice.',
      'Run a trolley clinic',
      'Leave the coin',
      'Tow it home by BMX',
      p.wheels,
    ],
    [
      'The footy club’s put your name on a tab. It’s a metre and a half long.',
      'Read it out at training',
      'Wash up after training',
      'Call the treasurer',
      p.marketIntel >= 15,
    ],
    [
      'The cool room’s full of raffle hams. Someone’s left your order on the lawn.',
      'Hold a flash sale',
      'Offer refunds',
      'Fetch the spare crates',
      p.inventorySpace >= 20,
    ],
    [
      'Two market managers have booked your grand opening for the same minute.',
      'Sprint between the two',
      'Send apologies',
      'Run the courtesy bus',
      (p.wheels ?? 0) >= 2,
    ],
    [
      'Your biggest customer wants proof the pies are local. The pastry’s got a Victorian postcode and a Queensland accent.',
      'Invite the cameras in',
      'Recall the batch',
      'Get the growers on air',
      p.marketIntel >= 30,
    ],
    [
      'Your portrait’s gone on a silo. The nose extends onto a second property.',
      'Sell tickets to the lookout',
      'Plant a row of gums',
      'Ask the mayor for a permit',
      p.reputation >= 40,
    ],
  ] as const
  // Each rank brings its own public embarrassment and something worth doing.
  const [problem, loud, quiet, option, ready] = trouble[tier]
  rows.push([
    'Bullshit',
    scene('snag-' + tier, problem, [
      offer(loud, fee, -2, 9),
      offer(quiet, 0, 2, -10),
      ...(ready ? [offer(option, fee + 60, 3, 4)] : []),
    ]),
    2,
  ])
  const [brief, action, alternative] = [
    [
      'The school wants a lolly count for its guessing jar. Nobody agrees whether the lid counts.',
      'Sell guesses',
      'Give the jar to prep',
    ],
    [
      'The local oval needs a boundary umpire. The line runs through a wedding.',
      'Call the newlyweds out',
      'Move the boundary',
    ],
    [
      'A warehouse has sent you 200 left thongs. The surf club’s got a matching problem.',
      'Broker the swap',
      'Donate the lot',
    ],
    [
      'The council wants a quote for a giant roadside prawn. The little model already needs a trailer.',
      'Pitch the big one',
      'Build a tiny town around it',
    ],
    [
      'Three regional shows are bidding for your last tray of vanilla slice.',
      'Take the highest bid',
      'Divide it with a ruler',
    ],
    [
      'Your pie chain is going national. The launch budget will cover one enormous pair of ceremonial scissors.',
      'Sell naming rights',
      'Let the apprentices cut the ribbon',
    ],
  ][tier]
  rows.push([
    'Market',
    scene('gig-' + tier, brief, [
      offer(action, fee * 2, 1, 12),
      offer(alternative, 0, 5, -8),
    ]),
    p.debt > 0 ? 2.5 : 1.7,
  ])
  return rows
}
