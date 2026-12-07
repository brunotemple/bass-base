import { describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LessonPage } from './LessonPage';
import { MicContext } from '../audio/useMicrophone';
import { ProgressProvider } from '../progress/ProgressContext';
import { emptyProgress } from '../progress/progress';
import { ScriptedMic } from '../test/scriptedMic';

// VexFlow needs real layout and fonts, and Tone needs Web Audio: neither exists in jsdom.
vi.mock('../components/Staff', () => ({
  Staff: ({ label }: { label: string }) => <figure aria-label={label} />,
}));
vi.mock('../components/RhythmStaff', () => ({
  RhythmStaff: ({ label }: { label: string }) => <figure aria-label={label} />,
}));
vi.mock('../audio/bass', () => ({
  playNote: vi.fn(() => Promise.resolve()),
  playSequence: vi.fn(() => Promise.resolve()),
  playChord: vi.fn(() => Promise.resolve()),
  stopAll: vi.fn(),
  ensureAudio: vi.fn(() => Promise.resolve()),
  setOctaveShift: vi.fn(),
}));

function renderLesson(id: string) {
  const mic = new ScriptedMic({ status: 'idle' });
  render(
    <MemoryRouter initialEntries={[`/lesson/${id}`]}>
      <MicContext.Provider value={mic}>
        <ProgressProvider initial={emptyProgress()}>
          <Routes>
            <Route path="/lesson/:lessonId" element={<LessonPage />} />
          </Routes>
        </ProgressProvider>
      </MicContext.Provider>
    </MemoryRouter>,
  );
  return mic;
}

const start = () => act(() => screen.getByRole('button', { name: 'Start lesson' }).click());

describe('lessons answered by playing', () => {
  it('turn the mic on when the lesson starts', async () => {
    const mic = renderLesson('reading-4');
    expect(screen.getByText(/Have your bass ready/)).toBeInTheDocument();
    await start();
    expect(mic.status).toBe('listening');
  });

  it('leave the mic off when no step listens', async () => {
    const mic = renderLesson('reading-1');
    expect(screen.queryByText(/Have your bass ready/)).toBeNull();
    await start();
    expect(mic.status).toBe('idle');
  });
});
