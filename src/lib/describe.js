// Turns raw detections into a short sentence a person can act on,
// e.g. "A person ahead, close. Two chairs on your left."

const MIN_SCORE = 0.5;
const MAX_GROUPS = 4;

const PLURALS = {
  person: 'people',
  mouse: 'mice',
  knife: 'knives',
  bus: 'buses',
  couch: 'couches',
  bench: 'benches',
  sandwich: 'sandwiches',
  toothbrush: 'toothbrushes',
  'wine glass': 'wine glasses',
  skis: 'skis',
  scissors: 'scissors',
};

const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

const WHERE = { left: 'on your left', ahead: 'ahead', right: 'on your right' };

export function plural(label, count) {
  if (count === 1) return label;
  return PLURALS[label] ?? `${label}s`;
}

function countPhrase(label, count) {
  if (count === 1) return `${/^[aeiou]/.test(label) ? 'an' : 'a'} ${label}`;
  return `${NUMBERS[count] ?? count} ${plural(label, count)}`;
}

// selfie: the front camera faces the user, so the image's left is their right.
export function position([x, , w], frameWidth, selfie = false) {
  let center = (x + w / 2) / frameWidth;
  if (selfie) center = 1 - center;
  if (center < 0.35) return 'left';
  if (center > 0.65) return 'right';
  return 'ahead';
}

// How much of the frame the object fills is a rough stand-in for distance.
export function closeness([, , w, h], frameWidth, frameHeight) {
  const share = (w * h) / (frameWidth * frameHeight);
  if (share > 0.4) return 2; // very close
  if (share > 0.15) return 1; // close
  return 0;
}

const CLOSE_WORDS = ['', ', close', ', very close'];

export function summarize(predictions, { width, height, selfie = false }) {
  const groups = new Map();

  for (const p of predictions) {
    if (p.score < MIN_SCORE) continue;
    const where = position(p.bbox, width, selfie);
    const key = `${p.class}|${where}`;
    const group = groups.get(key) ?? { label: p.class, where, count: 0, near: 0 };
    group.count += 1;
    group.near = Math.max(group.near, closeness(p.bbox, width, height));
    groups.set(key, group);
  }

  if (groups.size === 0) {
    return { text: "I don't see anything I recognise.", signature: '', hasClose: false };
  }

  const sorted = [...groups.values()]
    .sort((a, b) => b.near - a.near || b.count - a.count)
    .slice(0, MAX_GROUPS);

  const text = sorted
    .map((g) => {
      const sentence = `${countPhrase(g.label, g.count)} ${WHERE[g.where]}${CLOSE_WORDS[g.near]}.`;
      return sentence[0].toUpperCase() + sentence.slice(1);
    })
    .join(' ');

  // Used by auto mode to only speak when the scene really changes.
  const signature = [...new Set(sorted.map((g) => `${g.label}${g.near ? '!' : ''}`))].sort().join(',');

  return { text, signature, hasClose: sorted.some((g) => g.near > 0) };
}