// Parental gate question (AGENTS.md: parent areas and external links sit behind one; it is
// a gate, not legal consent). A multiplication written in words: easy for an adult, hard for
// a young child to guess, never timed. Pure so it can be tested.

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

export type GateQuestion = {
  /** e.g. "seven times eight" */
  prompt: string;
  answer: number;
  /** Three distinct choices in random order, one of them the answer. */
  choices: number[];
};

export function makeGateQuestion(random: () => number = Math.random): GateQuestion {
  const pick = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));
  const a = pick(6, 9);
  const b = pick(3, 9);
  const answer = a * b;

  // Plausible wrong answers: a neighbouring product, never the answer itself.
  const candidates = [a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b, answer + 10, answer - 10].filter(
    (n, i, all) => n > 0 && n !== answer && all.indexOf(n) === i,
  );
  const wrong: number[] = [];
  while (wrong.length < 2 && candidates.length > 0) {
    wrong.push(candidates.splice(Math.floor(random() * candidates.length), 1)[0]);
  }

  const choices = [answer, ...wrong];
  for (let i = choices.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }
  return { prompt: `${WORDS[a]} times ${WORDS[b]}`, answer, choices };
}
