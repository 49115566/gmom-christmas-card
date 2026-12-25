export type FamilyId = 'joy' | 'walter' | 'james' | 'craig' | 'bryce';

export interface FamilyNote {
  id: FamilyId;
  name: string;
  text: string;
  accent: 'gold' | 'berry' | 'pine' | 'cream' | 'blue';
}

const rawNotes: Record<FamilyId, string | undefined> = {
  joy: import.meta.env.VITE_NOTE_JOY,
  walter: import.meta.env.VITE_NOTE_WALTER,
  james: import.meta.env.VITE_NOTE_JAMES,
  craig: import.meta.env.VITE_NOTE_CRAIG,
  bryce: import.meta.env.VITE_NOTE_BRYCE,
};

const familyOrder: { id: FamilyId; name: string; accent: FamilyNote['accent'] }[] = [
  { id: 'joy', name: 'Joy', accent: 'berry' },
  { id: 'walter', name: 'Walter', accent: 'pine' },
  { id: 'james', name: 'James', accent: 'gold' },
  { id: 'craig', name: 'Craig', accent: 'blue' },
  { id: 'bryce', name: 'Bryce', accent: 'cream' },
];

/** Notes come from env vars. Blank or whitespace-only means "hide this card". */
export const familyNotes: FamilyNote[] = familyOrder
  .map(({ id, name, accent }) => {
    // Support real newlines (from .env files) and literal "\n" (from host variables).
    const text = (rawNotes[id] ?? '').replace(/\\n/g, '\n').trim();
    return { id, name, accent, text };
  })
  .filter((note) => note.text.length > 0);

export const hasFamilyNotes = familyNotes.length > 0;

export const cardNote = {
  salutation: "G'mom,",
  blocks: [
    "Of all the gifts we've ever opened, the one we treasure most is you.",
    'Thank you for the stories, the laughter, the meals, and the love that has always held the Truitts together.',
    'Being together with you is what makes it feel most like Christmas.',
    'We love you more than words can say.',
  ],
};

export const letter = {
  heading: "Dear G'mom,",
  paragraphs: cardNote.blocks,
  closing: 'Merry Christmas, G\'mom.',
  signoff: 'With all our love,',
  signature: 'Joy, Walter, James, Craig & Bryce',
  ps: 'P.S. Newt says woof — and Merry Christmas.',
};

export const storyCaptions = [
  '“’Twas the night before Christmas, when all through the house…”',
  '“Not a creature was stirring, not even a mouse.”',
];

export const morningCaption = 'One of the best parts of Christmas is having all of us together.';

export const ornaments: { title: string; text: string; color: string; pattern: string }[] = [
  {
    title: 'Your Laugh',
    text: "It's one of our favorite sounds—and it usually gets the rest of us laughing too.",
    color: 'berry',
    pattern: 'stars',
  },
  {
    title: 'Your Stories',
    text: "We love hearing the ones we've heard before as much as the new ones.",
    color: 'gold',
    pattern: 'stripes',
  },
  {
    title: 'Your Kindness',
    text: 'You notice when someone could use a hand, and you step in without making a fuss about it.',
    color: 'pine',
    pattern: 'dots',
  },
  {
    title: 'Your Generosity',
    text: "You're quick to share what you have, and you never make a big deal of it.",
    color: 'cream',
    pattern: 'snow',
  },
  {
    title: 'Your Patience',
    text: "You take your time, listen things through, and don't rush the people around you.",
    color: 'berry',
    pattern: 'swirl',
  },
  {
    title: 'Your Home',
    text: "It's a comfortable place to land—somewhere we can show up as we are and settle in.",
    color: 'gold',
    pattern: 'snow',
  },
  {
    title: 'Your Thoughtfulness',
    text: "You remember the little things—what someone likes, what they've been up to, how they're doing.",
    color: 'pine',
    pattern: 'stripes',
  },
  {
    title: 'Your Sense of Fun',
    text: "You can find the funny side of things, and you don't mind a little teasing.",
    color: 'cream',
    pattern: 'stars',
  },
  {
    title: 'Your Steadiness',
    text: "You're someone we can count on—not loud about it, just there when it matters.",
    color: 'blue',
    pattern: 'swirl',
  },
  {
    title: 'Your Hugs',
    text: 'A hug from you has a way of making a hard day feel a little more manageable.',
    color: 'gold',
    pattern: 'dots',
  },
  {
    title: 'Your Listening',
    text: "You hear people out, and you make it easy to say what's actually on our minds.",
    color: 'pine',
    pattern: 'snow',
  },
  {
    title: 'Your Love',
    text: 'It shows in the ordinary things: the check-ins, the hugs, the way you make time for us.',
    color: 'berry',
    pattern: 'stars',
  },
];

export const gallery = [
  {
    id: 'eve',
    label: 'December 24 · Christmas Eve',
    title: 'The Reading',
    caption: 'The five of us, one couch, a good book, and Newt keeping watch.',
    alt: 'Five family members sit close together on a burgundy couch in a living room lit by a Christmas tree, reading a story, while their dog Newt stands attentively in front of them.',
    webp: 'media/photo-eve.webp',
    jpg: 'media/photo-eve.jpg',
  },
  {
    id: 'morning',
    label: 'December 25 · Christmas Morning',
    title: 'The Gifts',
    caption: 'Blankets, presents from G\'mom, and happy chaos—all of us together.',
    alt: 'The same five family members smile from the couch in cozy blankets, holding up Christmas gifts and cards from G\'mom, with a decorated tree and kitchen behind them.',
    webp: 'media/photo-morning.webp',
    jpg: 'media/photo-morning.jpg',
  },
];
