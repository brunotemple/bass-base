import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Fretboard } from './Fretboard';
import { DrillRunner } from '../drills/DrillRunner';
import { seededRng } from '../music/random';

// VexFlow needs real layout and fonts, and Tone needs Web Audio: neither exists in jsdom.
vi.mock('./Staff', () => ({ Staff: ({ label }: { label: string }) => <figure aria-label={label} /> }));
vi.mock('../audio/bass', () => ({
  playNote: vi.fn(() => Promise.resolve()),
  playSequence: vi.fn(() => Promise.resolve()),
  stopAll: vi.fn(),
  ensureAudio: vi.fn(() => Promise.resolve()),
  setOctaveShift: vi.fn(),
}));

describe('Fretboard', () => {
  it('reports the tapped position', async () => {
    const onSelect = vi.fn();
    render(<Fretboard onSelect={onSelect} label="Test neck" />);
    await userEvent.click(screen.getByRole('button', { name: 'A string, fret 3' }));
    expect(onSelect).toHaveBeenCalledWith({ string: 1, fret: 3 });
    await userEvent.click(screen.getByRole('button', { name: 'E string, open' }));
    expect(onSelect).toHaveBeenLastCalledWith({ string: 0, fret: 0 });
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
