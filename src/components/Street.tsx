import type { Mate } from '../store/mates'

// Original cut-paper shapes for the illustrated stops. No external assets.
export function Street({
  town,
  night = false,
}: {
  town: string
  night?: boolean
}) {
  const west = town === 'Kings Cross'
  return (
    <svg
      aria-hidden="true"
      className="street"
      viewBox="0 0 360 96"
      preserveAspectRatio="xMidYMid slice"
    >
      <path
        fill={night ? '#233969' : west ? '#ff905e' : '#64d4ca'}
        d="M0 0h360v96H0z"
      />
      <circle
        cx={west ? 243 : 98}
        cy="36"
        r="26"
        fill={night ? '#f4f4ff' : '#ffdf73'}
      />
      <path
        fill="#fff"
        opacity=".7"
        d="M0 18h56q15-17 39 0h44l-19 3H0M262 31h38q15-19 26-1h34v3h-83"
      />
      <g stroke="#141522" strokeWidth="2" strokeLinejoin="round">
        <path
          fill={night ? '#344266' : '#ad5366'}
          d="M0 53h22V34h20V15h22v32h31V33h27v24h25V45h44V27h23v33h28V49h28v-8h34v-8h25v15h31v48H0Z"
        />
        <path
          fill="#162b38"
          d="M0 71h34V53h43v9h61V44h24v16h35v-9h30v11h53V48h35V38h13v26h32v32H0Z"
        />
        <path
          stroke="#ffc855"
          strokeWidth="4"
          strokeDasharray="5 5"
          d="M47 22h15M47 30h15m79 22h16m43-17h9m-9 7h9m68 29h29"
        />
        <path
          fill="none"
          d="M0 1q64 51 168 12q106 40 192-6M168 6v84m-9-77h19"
        />
        <path fill="#f6bd54" d="M10 81h183V51H10zM6 49l16-8h159l16 10H6Z" />
        <path fill="#ec5c49" d="M10 49h183l6 13H5z" />
        <path
          stroke="#fff"
          strokeWidth="8"
          strokeDasharray="8 10"
          d="M11 56h180"
        />
        <path fill="#243346" d="M0 81h360v15H0z" />
        <path
          stroke="#ffe4a2"
          strokeWidth="3"
          strokeDasharray="24 16"
          d="M0 89h360"
        />
        <g
          className="bus"
          transform={west ? 'translate(235 0)' : 'translate(209 0)'}
        >
          <path fill="#fad045" d="M2 78V44q0-6 6-6h77q7 0 10 9l5 22v12H4Z" />
          <path fill="#203d50" d="M9 46h69v19H9ZM83 46h8l6 19H83z" />
          <path
            stroke="#f5b740"
            strokeWidth="3"
            d="M21 46v20m14-20v20m14-20v20m14-20v20"
          />
          <path stroke="#ea604c" strokeWidth="5" d="M4 72h93" />
          <circle cx="22" cy="80" r="8" fill="#191828" />
          <circle cx="80" cy="80" r="8" fill="#191828" />
          <circle cx="22" cy="80" r="3" fill="#f4fafc" />
          <circle cx="80" cy="80" r="3" fill="#f4fafc" />
        </g>
      </g>
    </svg>
  )
}
export function Local({ name }: { name: Mate }) {
  const dot = name === 'Dot',
    woz = name === 'Woz'
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 110 110"
      className="local-face"
      stroke="#211931"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        fill={dot ? '#26c1bb' : woz ? '#f06849' : '#916ce2'}
        d="M10 112q0-35 37-34h16q35-3 38 34Z"
      />
      <path fill="#fff" d="M27 86q8-8 17-9h22q9 1 15 9L67 99l-12-9-14 9Z" />
      <path
        fill={dot ? '#dcd6f1' : woz ? '#6a3827' : '#422443'}
        d="M27 69Q3 69 16 44 5 17 31 20 36-3 58 10 87-1 90 25q17 6 6 28 5 33-24 20Z"
      />
      <path
        fill={woz ? '#e89e73' : '#fac093'}
        d="M24 49q-9 0-6 10 2 8 10 9 8 22 28 21 24-1 27-22 10 0 10-13-1-7-8-6V31Q58 13 25 34Z"
      />
      {dot ? (
        <>
          <path
            fill="#fff"
            d="M22 49Q12 27 35 22 31 9 47 12 66-2 73 18q24-5 16 28L68 25Q52 44 22 49Z"
          />
          <path
            fill="#b72962"
            d="M21 46l31 3-2 8q-4 10-17 6ZM89 45l-28 3 2 9q5 10 16 4z"
          />
          <path d="M51 52q5-4 11 0" fill="none" />
          <path stroke="#fff" d="M29 50l7 7m32-6 5 5" />
          <circle fill="#ffce3b" cx="22" cy="71" r="5" />
          <circle fill="#ffce3b" cx="88" cy="71" r="5" />
        </>
      ) : (
        <>
          <path
            fill={woz ? '#ef5132' : '#4f2650'}
            d="M19 43Q13 6 53 8q27 0 35 22l15 7-17 4-34-9Z"
          />
          <path
            fill="white"
            d="M30 53q8-18 20-1-2 13-20 1Zm32-2q10-17 19 1-5 11-19-1Z"
          />
          <path strokeWidth="5" d="M44 51v3m30-4v3" />
          {woz ? (
            <path
              fill="#6a3827"
              d="M55 63q-21-5-25 13l25-6 24 7q-6-19-24-14Z"
            />
          ) : (
            <path
              strokeWidth="6"
              fill="none"
              d="M18 56Q5 9 47 6q54-6 46 53M18 44v18m75-17v17L74 76"
            />
          )}
        </>
      )}
      <path fill="none" d="M54 55l5 7-6 1" />
      <path
        fill="#fff"
        d={woz ? 'M47 76h16q-10 10-16 0Z' : 'M41 70q12 2 27-3-13 22-27 3Z'}
      />
    </svg>
  )
}
