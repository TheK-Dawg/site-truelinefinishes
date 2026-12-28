/**
 * THE QUESTIONS PEOPLE TAP ON THE WAY DOWN A PAGE. Each answer is TrueLine Finishes' own published wording
 * (services/*.ts, faq.ts); `add` is the line that goes into the quote form. A service page gets the new parts
 * when its slug is here. Never ask when the work is wanted or what the budget is.
 */
export interface Option { t: string; say: string; add: string; photo?: string }
export interface Question { q: string; title: string; lead?: string; multi?: boolean; label?: string; options: Option[] }

export const wallsNow: Question = {
  q: 'surface-condition', title: 'What are your walls like now?', lead: 'Tap the closest match and see what gets done about it before any paint is opened.',
  options: [
    { t: 'Cracks, dents and old holes', say: 'Hairline cracks are opened up and filled, and everything is sanded flat before paint. It comes with the job.', add: 'Walls have cracks, dents or holes', photo: 'stairs-filled-0163' },
    { t: 'Bare or brand-new plaster', say: 'Brand-new plaster gets a mist coat first, a thinned coat that soaks in and seals it, so the finish bonds instead of flaking.', add: 'Walls are bare or new plaster', photo: 'lounge-alcoves-prepared-0099' },
    { t: 'Flaking paint on the woodwork', say: 'Woodwork is sanded so the new coat grips rather than peels, and gaps along the frames are caulked.', add: 'Paint is flaking on the woodwork', photo: 'window-prepared-0034' },
    { t: 'Sound, just tired', say: 'Then it is a light sand, a tidy of the edges and a fresh finish. Matt suits most walls and ceilings.', add: 'Walls are sound but tired', photo: 'grey-bedroom-0197' },
    { t: 'Not sure', say: 'That is fine. Say what you can see and it gets talked through before anything is quoted.', add: 'Not sure what state the walls are in', photo: 'room-before-patched-0139' },
  ],
};
export const property: Question = {
  q: 'inside-outside', title: 'Is it a home, or business premises?',
  options: [
    { t: 'A home', say: 'From one room to every room, inside or out.', add: 'It is a home' },
    { t: 'Business premises', say: 'Offices, restaurants, schools, hotels, spas, leisure centres and local businesses get the same preparation.', add: 'It is business premises' },
    { t: 'A rented property', say: 'Fine. Say which rooms need doing and what state they are in.', add: 'It is a rented property' },
  ],
};
export const articleWalls: Question = {
  q: 'surface-condition', title: 'What are the walls like in your room?',
  options: [
    { t: 'Cracks and old holes', say: 'Opened up, filled and sanded flat first. It is part of the job.', add: 'Walls have cracks and old holes' },
    { t: 'New plaster', say: 'It gets a mist coat first, so the finish coats bond.', add: 'Walls are new plaster' },
    { t: 'Sound, just tired', say: 'Then it is mostly about the colour and the finish. There is a finish picker further down.', add: 'Walls are sound but tired' },
    { t: 'Not sure', say: 'That is fine. Say what you can see and it gets talked through.', add: 'Not sure what state the walls are in' },
  ],
};
/** Articles that carry the new parts. The others stay exactly as they are until the look is approved. */
export const articleLook = new Set(['interior-painting-ilkley']);

export const serviceQuestions: Record<string, { first: Question; second: Question; third: Question; house?: boolean; finish?: boolean }> = {
  'interior-painting': {
    house: true, finish: true,
    first: { q: 'surface-condition', title: 'What is on the walls at the moment?', options: [
      { t: 'Fresh, bare plaster', say: 'It gets a mist coat first, a thinned coat that soaks in and seals it, so the finish coats bond properly.', add: 'Walls are fresh plaster' },
      { t: 'Old paint, a few cracks', say: 'Holes and hairline cracks are filled and sanded smooth before any paint goes on. That comes with the job.', add: 'Walls have old paint and a few cracks' },
      { t: 'Dark or bold colour', say: 'Worth saying up front, along with the colour you want instead. It gets talked through with you.', add: 'Walls are a dark or bold colour now' },
      { t: 'Wallpaper', say: 'Say whether it is staying or coming down. TrueLine Finishes hangs wallpaper too.', add: 'There is wallpaper on the walls' },
      { t: 'Not sure', say: 'No problem. Describe what you can see in the form, in your own words.', add: 'Not sure what is on the walls' },
    ] },
    second: { q: 'surfaces', title: 'Which woodwork needs doing?', lead: 'Tap as many as you like.', multi: true, label: 'Woodwork', options: [
      { t: 'Skirting boards', say: 'Gaps along the top are caulked, so the line where wall meets wood is a clean one.', add: 'skirting boards' },
      { t: 'Doors and frames', say: 'Doors and architraves are sanded first, so the new coat grips.', add: 'doors and frames' },
      { t: 'Spindles and handrails', say: 'Each spindle is sanded, filled where it needs it and painted.', add: 'spindles and handrails' },
      { t: 'Window boards', say: 'Frames and boards are caulked where they meet the wall.', add: 'window boards' },
      { t: 'Kitchen doors', say: 'Painted by hand as part of a kitchen job.', add: 'kitchen doors' },
    ] },
    third: { q: 'furniture', title: 'What is in the room?', options: [
      { t: 'Nothing, it is empty', say: 'Then only the floor needs covering before preparation starts.', add: 'The room is empty' },
      { t: 'Furniture that can move', say: 'Floors and furniture are covered and protected before any preparation starts.', add: 'There is furniture that can be moved' },
      { t: 'Big pieces that stay put', say: 'They get covered where they stand, and the room is kept protected until the work is finished.', add: 'There is heavy furniture that stays in the room' },
    ] },
  },
};
