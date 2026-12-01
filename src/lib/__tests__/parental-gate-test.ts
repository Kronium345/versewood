import { makeGateQuestion } from '../parental-gate';

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

test('every question has three distinct positive choices including the answer', () => {
  for (let seed = 1; seed < 500; seed++) {
    const q = makeGateQuestion(seeded(seed));
    expect(q.choices).toHaveLength(3);
    expect(new Set(q.choices).size).toBe(3);
    expect(q.choices).toContain(q.answer);
    expect(q.choices.every((n) => n > 0)).toBe(true);
  }
});

test('the prompt is in words and matches the answer', () => {
  const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  for (let seed = 1; seed < 200; seed++) {
    const q = makeGateQuestion(seeded(seed));
    expect(q.prompt).not.toMatch(/\d/);
    const [a, , b] = q.prompt.split(' ');
    expect(words.indexOf(a) * words.indexOf(b)).toBe(q.answer);
    expect(q.answer).toBeGreaterThanOrEqual(18); // never a trivially small product
  }
});

test('the answer is not always in the same position', () => {
  const positions = new Set<number>();
  for (let seed = 1; seed < 100; seed++) {
    const q = makeGateQuestion(seeded(seed));
    positions.add(q.choices.indexOf(q.answer));
  }
  expect(positions.size).toBe(3);
});
