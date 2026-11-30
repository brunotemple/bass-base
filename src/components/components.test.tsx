import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Fretboard } from './Fretboard';
import { DrillRunner } from '../drills/DrillRunner';
import { seededRng } from '../music/random';
import { createQuestion } from '../drills/questions';
import { stringName } from '../music/fretboard';

// VexFlow needs real layout and fonts, and Tone needs Web Audio: neither exists in jsdom.
vi.mock('./Staff', () => ({ Staff: ({ label }: { label: string }) => <figure aria-label={label} /> }));
vi.mock('../audio/bass', () => ({
  playNote: vi.fn(() => Promise.resolve()),
  playSequence: vi.fn(() => Promise.resolve()),
  playChord: vi.fn(() => Promise.resolve()),
  stopAll: vi.fn(),
  ensureAudio: vi.fn(() => Promise.resolve()),
  setOctaveShift: vi.fn(),
}));

describe('Fretboard', () => {
  it('reports the tapped position', async () => {
    const onSelect = vi.fn();
    render(<Fretboard onSelect={onSelect} label="Test neck" />);
    await userEvent.click(screen.getByRole('button', { name: 'A string, fret 3' }));
    expect(onSelect).toHaveBeenCalledWith({ open: 33, fret: 3 });
    await userEvent.click(screen.getByRole('button', { name: 'E string, open' }));
    expect(onSelect).toHaveBeenLastCalledWith({ open: 28, fret: 0 });
  });

  it('is not clickable when disabled', () => {
    render(<Fretboard onSelect={() => undefined} disabled label="Test neck" />);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });
});

describe('DrillRunner', () => {
  it('runs a short reading drill to the end', async () => {
    const onFinish = vi.fn();
    const onResult = vi.fn();
    render(
      <DrillRunner
        config={{ kind: 'read-name', level: 1 }}
        length={2}
        onFinish={onFinish}
        onResult={onResult}
        rng={seededRng(3)}
      />,
    );
    expect(screen.getByText('Question 1 of 2')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'G' }));
    expect(screen.getByRole('status')).toHaveTextContent(/Correct|Not quite/);
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Question 2 of 2')).toBeInTheDocument();
    await userEvent.keyboard('b');
    await userEvent.click(screen.getByRole('button', { name: 'See results' }));
    expect(onResult).toHaveBeenCalledTimes(2);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ total: 2 }));
  });
});

describe('chord shape drill', () => {
  it('is answered by tapping every note of the shape', async () => {
    const config = { kind: 'chord-shape', level: 3 } as const;
    const question = createQuestion(config, seededRng(5));
    if (question.kind !== 'chord-shape') throw new Error('wrong kind');
    render(<DrillRunner config={config} length={1} rng={seededRng(5)} />);
    for (const p of question.shape.positions) {
      const name =
        p.fret === 0 ? `${stringName(p.open)} string, open` : `${stringName(p.open)} string, fret ${p.fret}`;
      await userEvent.click(screen.getByRole('button', { name }));
    }
    expect(screen.getByRole('status')).toHaveTextContent('Correct');
  });

  it('marks a note outside the shape as a mistake', async () => {
    const config = { kind: 'chord-shape', level: 3 } as const;
    const question = createQuestion(config, seededRng(5));
    if (question.kind !== 'chord-shape') throw new Error('wrong kind');
    render(<DrillRunner config={config} length={1} rng={seededRng(5)} />);
    const [low, ...rest] = question.shape.positions;
    // One fret above the lowest note is never in a closed 7th shape.
    await userEvent.click(
      screen.getByRole('button', { name: `${stringName(low.open)} string, fret ${low.fret + 1}` }),
    );
    for (const p of [low, ...rest])
      await userEvent.click(
        screen.getByRole('button', { name: `${stringName(p.open)} string, fret ${p.fret}` }),
      );
    expect(screen.getByRole('status')).toHaveTextContent(/Not quite.*1 wrong note/);
  });
});
