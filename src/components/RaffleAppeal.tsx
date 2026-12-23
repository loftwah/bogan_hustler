import { useEffect, useRef, useState } from 'react'

const saveKey = 'boganHustler.raffleAppeal'

const openings = {
  witness: {
    title: 'Call the ticket seller',
    intent: 'The rival says the seller never saw the numbers on the roll.',
    defence: 'Compare the seller’s ledger with the tickets',
    shortcut: 'Ask the rival to read out the winner',
    cleared:
      'The seller reads both numbers from the ledger. The club can award the original prize.',
    held: 'The rival reads the disputed number again. The club holds the prize for a recount.',
  },
  stubs: {
    title: 'Bring the ticket stubs to the table',
    intent: 'The rival says both stubs came from the same roll.',
    defence: 'Match the perforations against the two rolls',
    shortcut: 'Draw a new ticket from the box',
    cleared: 'The edges match two different rolls. The club clears the draw.',
    held: 'The new ticket came from the disputed box. The club holds the prize for a recount.',
  },
} as const

type Opening = keyof typeof openings
type Response = 'defence' | 'shortcut'
type Appeal = {
  opening: Opening | null
  response: Response | null
}

const emptyAppeal: Appeal = { opening: null, response: null }
const actionClass =
  'min-h-11 rounded-md border border-white/30 bg-white px-3 py-2 text-left font-semibold text-[#171717] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff7859]'

function readAppeal(): Appeal | null {
  try {
    const saved = localStorage.getItem(saveKey)
    if (!saved) return null
    const value = JSON.parse(saved)
    if (value?.opening === null && value.response === null) return emptyAppeal
    if (
      (value?.opening === 'witness' || value?.opening === 'stubs') &&
      (value.response === null ||
        value.response === 'defence' ||
        value.response === 'shortcut')
    )
      return { opening: value.opening, response: value.response }
  } catch {
    // Missing storage or an invalid save leaves the existing raffle result available.
  }
  return null
}

export default function RaffleAppeal() {
  const [appeal, setAppeal] = useState(readAppeal)
  const [saveFailed, setSaveFailed] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const advance = useRef(false)
  const encounter = appeal?.opening ? openings[appeal.opening] : null

  useEffect(() => {
    if (advance.current) {
      heading.current?.focus()
      advance.current = false
    }
  }, [appeal])

  function save(next: Appeal) {
    try {
      localStorage.setItem(saveKey, JSON.stringify(next))
      advance.current = true
      setAppeal(next)
      setSaveFailed(false)
    } catch {
      setSaveFailed(true)
    }
  }

  return (
    <section
      className="mt-4 border-t border-white/25 pt-4"
      aria-labelledby="raffle-appeal"
    >
      <h4
        ref={heading}
        tabIndex={-1}
        id="raffle-appeal"
        className="mb-2 text-lg font-bold"
      >
        The raffle appeal
      </h4>
      {!appeal && (
        <>
          <p className="mb-3">
            A rival ticket holder wants the club to run the draw again.
          </p>
          <button
            type="button"
            className={actionClass}
            onClick={() => save(emptyAppeal)}
          >
            Hear the appeal
          </button>
        </>
      )}
      {appeal && !encounter && (
        <>
          <p className="mb-3">
            The rival wants an immediate redraw. The steward gives you one turn
            to bring evidence.
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {(Object.keys(openings) as Opening[]).map(opening => (
              <button
                type="button"
                key={opening}
                className={actionClass}
                onClick={() => save({ opening, response: null })}
              >
                {openings[opening].title}
              </button>
            ))}
          </div>
        </>
      )}
      {appeal?.opening && !appeal.response && encounter && (
        <>
          <dl className="mb-4 rounded-lg bg-[#262626] p-3">
            <dt className="text-sm font-bold text-[#ffb5a4]">
              The rival’s move
            </dt>
            <dd>{encounter.intent}</dd>
          </dl>
          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              className={actionClass}
              onClick={() =>
                save({ opening: appeal.opening, response: 'defence' })
              }
            >
              {encounter.defence}
            </button>
            <button
              type="button"
              className={actionClass}
              onClick={() =>
                save({ opening: appeal.opening, response: 'shortcut' })
              }
            >
              {encounter.shortcut}
            </button>
          </div>
        </>
      )}
      {appeal?.response && encounter && (
        <p role="status" className="border-l-4 border-[#ff7859] pl-3">
          <strong>
            {appeal.response === 'defence' ? 'Draw cleared. ' : 'Draw held. '}
          </strong>
          {appeal.response === 'defence' ? encounter.cleared : encounter.held}
        </p>
      )}
      {saveFailed && (
        <p role="alert" className="mt-3">
          Could not save the appeal. This turn is still open.
        </p>
      )}
    </section>
  )
}
