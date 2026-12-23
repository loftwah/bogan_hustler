import { useState } from 'react'
import RaffleAppeal from './RaffleAppeal'

const saveKey = 'boganHustler.clubScoreboard'

const turns = {
  spot: {
    title: 'Read the ticket stubs',
    result:
      'The printer jams. You match the handwritten stubs and save the draw.',
  },
  swap: {
    title: 'Swap the printer rolls',
    result:
      'The printer wakes up. The sausage sizzle has sold the tickets twice.',
  },
} as const

type Turn = keyof typeof turns

function readTurn(): Turn | null {
  try {
    const saved = localStorage.getItem(saveKey)
    return saved === 'spot' || saved === 'swap' ? saved : null
  } catch {
    return null
  }
}

export default function ClubScoreboard() {
  const [turn, setTurn] = useState<Turn | null>(readTurn)
  const [saveFailed, setSaveFailed] = useState(false)

  function play(choice: Turn) {
    if (turn) return
    try {
      localStorage.setItem(saveKey, choice)
      setTurn(choice)
      setSaveFailed(false)
    } catch {
      setSaveFailed(true)
    }
  }

  return (
    <section
      className="rounded-xl border border-white/25 bg-[#171717] p-4 text-white"
      aria-labelledby="club-scoreboard"
    >
      <h3 id="club-scoreboard" className="mb-2 text-xl font-bold">
        The club raffle
      </h3>
      {turn ? (
        <>
          <p role="status" className="border-l-4 border-[#ff7859] pl-3">
            {turns[turn].result}
          </p>
          <RaffleAppeal />
        </>
      ) : (
        <>
          <p className="mb-3">
            Two tickets claim the same prize. The printer has one roll left.
          </p>
          <dl className="mb-4 rounded-lg bg-[#262626] p-3">
            <dt className="text-sm font-bold text-[#ffb5a4]">Next up</dt>
            <dd>
              The club secretary prints the winner as soon as you hand her the
              roll.
            </dd>
          </dl>
          <div className="grid gap-2 sm:grid-cols-2">
            {(Object.keys(turns) as Turn[]).map(choice => (
              <button
                type="button"
                key={choice}
                onClick={() => play(choice)}
                className="min-h-11 rounded-md border border-white/30 bg-white px-3 py-2 text-left font-semibold text-[#171717] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff7859]"
              >
                {turns[choice].title}
              </button>
            ))}
          </div>
          {saveFailed && (
            <p role="alert" className="mt-3">
              Could not save your turn. Try again when storage is available.
            </p>
          )}
        </>
      )}
    </section>
  )
}
