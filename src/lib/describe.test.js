import { describe, expect, it } from 'vitest';
import { closeness, plural, position, summarize } from './describe.js';

const frame = { width: 1000, height: 1000 };
const box = (x, w = 100, h = 100) => [x, 0, w, h];

describe('position', () => {
  it('splits the frame into left, ahead and right', () => {
    expect(position(box(50), 1000)).toBe('left');
    expect(position(box(450), 1000)).toBe('ahead');
    expect(position(box(850), 1000)).toBe('right');
  });

  it('flips sides for the selfie camera', () => {
    expect(position(box(50), 1000, true)).toBe('right');
  });
});

describe('closeness', () => {
  it('grows with the share of the frame', () => {
    expect(closeness(box(0, 100, 100), 1000, 1000)).toBe(0);
    expect(closeness(box(0, 500, 500), 1000, 1000)).toBe(1);
    expect(closeness(box(0, 800, 800), 1000, 1000)).toBe(2);
  });
});

describe('plural', () => {
  it('handles irregular labels', () => {
    expect(plural('person', 2)).toBe('people');
    expect(plural('chair', 3)).toBe('chairs');
    expect(plural('cup', 1)).toBe('cup');
  });
});

describe('summarize', () => {
  it('says when nothing is found', () => {
    expect(summarize([], frame).text).toBe("I don't see anything I recognise.");
  });

  it('ignores low-confidence detections', () => {
    const out = summarize([{ class: 'dog', score: 0.3, bbox: box(450) }], frame);
    expect(out.signature).toBe('');
  });

  it('groups, counts and puts close things first', () => {
    const out = summarize(
      [
        { class: 'chair', score: 0.9, bbox: box(50) },
        { class: 'chair', score: 0.8, bbox: box(100) },
        { class: 'person', score: 0.9, bbox: [300, 0, 500, 500] },
      ],
      frame,
    );
    expect(out.text).toBe('A person ahead, close. Two chairs on your left.');
    expect(out.hasClose).toBe(true);
    expect(out.signature).toBe('chair,person!');
  });

  it('uses "an" before vowels', () => {
    const out = summarize([{ class: 'umbrella', score: 0.9, bbox: box(850) }], frame);
    expect(out.text).toBe('An umbrella on your right.');
  });
});