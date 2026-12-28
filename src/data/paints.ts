/**
 * THE PAINT CARD (full upgrade, 28 Dec 2026). Colours picked from TrueLine Finishes' own finished jobs, so
 * every swatch is a colour that has really gone on a wall or a door here. `wall` is the colour on the wall
 * in the picture; `deep` is the darker ground that text sits on (white on every `deep` is 8:1 or better).
 * They are screen matches from photographs, never a manufacturer's shade, and the page says so.
 */
export const paints = [
  { id: 'bedroom-green', name: 'Bedroom green', from: 'The colour really on these walls', wall: '#5E9273', deep: '#173D2B', tint: '#DCE9E0', photo: 'green-bedroom-0131' },
  { id: 'door-blue', name: 'Cottage door blue', from: 'From a stable door on a stone cottage', wall: '#34639F', deep: '#0F2B55', tint: '#DBE5F2', photo: 'navy-front-door-stone-0032' },
  { id: 'lounge-navy', name: 'Lounge navy', from: 'From a lounge feature wall', wall: '#2E4C5E', deep: '#10232E', tint: '#DCE5EA', photo: 'lounge-navy-feature-wall-0037' },
  { id: 'terrace-sage', name: 'Terrace sage', from: 'From a front door on a stone terrace', wall: '#8AA892', deep: '#294334', tint: '#E1EAE3', photo: 'stone-terrace-sage-door-0191' },
  { id: 'stand-burgundy', name: 'Stand burgundy', from: 'From an exhibition stand', wall: '#7E2442', deep: '#430F20', tint: '#F1DDE3', photo: 'exhibition-stand-burgundy-0194' },
  { id: 'media-charcoal', name: 'Media wall charcoal', from: 'From a painted media wall', wall: '#4B4D53', deep: '#1D1F24', tint: '#E3E4E6', photo: 'media-wall-finished-0095' },
  { id: 'cream-room', name: 'Cream room', from: 'From a room painted cream throughout', wall: '#E2D2B0', deep: '#4D3F22', tint: '#F4EDDD', photo: 'cream-room-0082' },
] as const;
