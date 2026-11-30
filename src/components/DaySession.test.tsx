import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { DaySession } from './DaySession';
import { ProgressProvider } from '../progress/ProgressContext';
import { emptyProgress } from '../progress/progress';
import { sessionPlan } from '../progress/routine';

const MONDAY = new Date('2026-11-23T12:00:00');

function renderSession(session: number, readOnly = false) {
  return render(
    <ProgressProvider initial={emptyProgress()}>
      <MemoryRouter>
        <DaySession date={MONDAY} plan={sessionPlan(session)} readOnly={readOnly} />
      </MemoryRouter>
    </ProgressProvider>,
  );
}

describe('DaySession', () => {
  it('shows each block with its minutes and counts ticks', async () => {
    renderSession(2);
    expect(screen.getByText(/0 of 4 blocks done/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Done: Chords, 8 minutes' }));
    expect(screen.getByText(/1 of 4 blocks done/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open tuner' })).toHaveAttribute('href', '/tuner');
    // A ticked block folds to one struck line, so Chords no longer offers its Start link.
    expect(screen.getAllByRole('link', { name: /^Start: / })).toHaveLength(2);
  });

  it('rates each skill in the weekly check', async () => {
    renderSession(5);
    const ear = screen.getByRole('radiogroup', { name: 'Ear training' });
    const hard = within(ear).getByRole('radio', { name: 'Hard' });
    await userEvent.click(hard);
    expect(hard).toHaveAttribute('aria-checked', 'true');
  });

  it('cannot be ticked on a future day', () => {
    renderSession(1, true);
    expect(screen.getByRole('checkbox', { name: 'Done: Reading, 12 minutes' })).toBeDisabled();
    expect(screen.queryByRole('link')).toBeNull();
  });
});
