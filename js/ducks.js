// The characters: the duck plays the visitor, the robot duck is my AI.

const HATS = {
  // Release Captain: a cap with a badge.
  captain: `
    <g transform="translate(0 15)"><path d="M100 14C92-20 122-40 154-38c32 1 54 18 46 50-30-12-70-12-100 2z" fill="#fff"/>
    <path d="M100 14c-2-8-2-14 0-20 32-12 70-12 100 0 2 6 2 12 0 18-30-12-70-12-100 2z" fill="#0b1250"/>
    <path d="M168 6c22 0 40 6 46 18-16 4-36 0-50-8z" fill="#0b1250"/>
    <circle cx="150" cy="-22" r="8" fill="#ffcf24"/></g>`,
  // Bug Magnet: a magnet with two bugs flying at it.
  magnet: `
    <g transform="rotate(-14 150 -10)">
      <path d="M122-34v22a28 28 0 0 0 56 0v-22" fill="none" stroke="#d92d20" stroke-width="17"/>
      <path d="M122-41v13M178-41v13" stroke="#fff" stroke-width="17"/>
    </g>
    <g fill="#0b1250" stroke="#0b1250" stroke-width="3" stroke-linecap="round">
      <path d="M78-34l-9-5M76-26l-11 2M100-34l8-6M102-26l10 2" fill="none"/><ellipse cx="89" cy="-29" rx="12" ry="8"/>
      <path d="M212-22l-8-7M210-13l-10 2M234-22l8-6M236-13l10 2" fill="none"/><ellipse cx="223" cy="-17" rx="12" ry="8"/>
    </g>`,
  // Gatekeeper: a barrier that is down.
  gatekeeper: `
    <rect x="6" y="104" width="20" height="96" rx="4" fill="#0b1250"/>
    <rect x="2" y="112" width="244" height="24" rx="6" fill="#fff"/>
    <path d="M34 112h26l-14 24H20zM86 112h26l-14 24H72zM138 112h26l-14 24h-26zM190 112h26l-14 24h-26z" fill="#d92d20"/>
    <circle cx="16" cy="124" r="6" fill="#ffcf24"/>`,
  // Diplomat: a bow tie.
  diplomat: `
    <path d="M150 112l-32-18c-6 14-6 26 0 38zM150 112l32-20c8 14 8 26 2 40z" fill="#d92d20"/>
    <circle cx="150" cy="112" r="9" fill="#a81c12"/>`,
  // Log File: glasses for reading everything.
  logfile: `
    <path d="M106 44l40 4M181 46l8 1" stroke="#0b1250" stroke-width="6"/>
    <circle cx="164" cy="48" r="20" fill="#fff" fill-opacity=".28" stroke="#0b1250" stroke-width="6"/>`,
  // Fire Alarm: a siren.
  alarm: `
    <path d="M118-8l-14-7M126-26l-9-13M150-34v-14M174-26l9-13M182-8l14-7" stroke="#ff7a1a" stroke-width="6" stroke-linecap="round"/>
    <path d="M129 10v-10a21 21 0 0 1 42 0v10z" fill="#d92d20"/><path d="M138 4v-5a11 11 0 0 1 8-10" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>
    <rect x="120" y="9" width="60" height="13" rx="4" fill="#0b1250"/>`,
  // Delegator: a tie and a coffee.
  delegator: `
    <path d="M140 106h22l-5 13h-12z" fill="#a81c12"/><path d="M145 119h12l9 40-15 16-15-16z" fill="#d92d20"/>
    <path d="M232 158h8a11 11 0 0 1 0 22h-8" fill="none" stroke="#fff" stroke-width="6"/><path d="M198 150h36v32a10 10 0 0 1-10 10h-16a10 10 0 0 1-10-10z" fill="#fff"/><path d="M198 158h36v7h-36z" fill="#7a4a2b"/>
    <path d="M208 140c-5-7 5-10 0-18M224 140c-5-7 5-10 0-18" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>`,
  // Optimist: sunglasses.
  optimist: `
    <path d="M106 40l36 0" stroke="#0b1250" stroke-width="7"/>
    <path d="M138 32h62c2 26-8 38-28 38-22 0-34-12-34-38z" fill="#0b1250"/>
    <path d="M148 40l16 0-14 18c-2-6-3-12-2-18z" fill="#fff" opacity=".45"/>`,
};

function character({ robot = false, hat = '', mood = '' } = {}) {
  const face = robot
    ? `<path d="M150 16v-26" stroke="#8d9ae6" stroke-width="7"/><circle class="antenna" cx="150" cy="-18" r="11" fill="#d92d20"/>
       <rect x="130" y="34" width="68" height="32" rx="16" fill="#0b1250"/><circle class="scan" cx="164" cy="50" r="8" fill="#7df5d8"/>
       <circle cx="118" cy="66" r="4" fill="#8d9ae6"/><circle cx="54" cy="130" r="4" fill="#8d9ae6"/><circle cx="186" cy="138" r="4" fill="#8d9ae6"/>`
    : `<g class="eye"><circle cx="164" cy="48" r="15" fill="#fff"/><g class="pupil"><circle cx="166" cy="49" r="9" fill="#0b1250"/><circle cx="169" cy="45" r="3" fill="#fff"/></g></g>
       <path class="eye-happy" d="M150 54c4-16 26-16 30 0" fill="none" stroke="#0b1250" stroke-width="7" stroke-linecap="round"/>
       <path class="sweat" d="M112 18c9 12 12 18 12 24a12 12 0 0 1-24 0c0-6 3-12 12-24z" fill="#a9d4ff"/>`;
  return `
  <svg class="character ${robot ? 'robot' : ''} ${mood}" viewBox="0 -52 252 262" aria-hidden="true">
    <ellipse cx="118" cy="196" rx="92" ry="10" fill="#0b1250" opacity=".28"/>
    <g class="whole">
      <path class="skin" d="M28 108c-6 48 28 84 88 84 58 0 92-30 92-72 0-14-5-25-12-33-12 14-30 21-49 17-10-2-20-5-31-5-34 0-54 26-88 9z"/>
      <circle class="skin" cx="150" cy="62" r="46"/>
      <path class="shade" d="M27 122c1 42 34 70 89 70 58 0 92-30 92-72 0-5-1-9-2-13-6 38-44 59-92 59-42 0-74-14-87-44z"/>
      <path class="wing" d="M60 126c8 34 66 44 90 0-20 8-38 6-52-8-10 10-24 12-38 8z"/>
      <path d="M188 66c14 8 30 8 38 0-4 14-26 18-38 10z" fill="#d95f00"/>
      <path d="M190 52c16-5 34-2 44 8-8 11-26 15-44 10-6-5-6-13 0-18z" fill="#ff7a1a"/>
      ${face}
      ${HATS[hat] || ''}
    </g>
  </svg>`;
}
