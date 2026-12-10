import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DrillRunner } from './DrillRunner';
import { createQuestion, soundingOf, type DrillConfig, type Question } from './questions';
import { MicContext } from '../audio/useMicrophone';
import { LatencyCalibration } from '../components/LatencyCalibration';
import { ProgressProvider } from '../progress/ProgressContext';
import { emptyProgress } from '../progress/progress';
import { midiAt } from '../music/fretboard';
import { seededRng } from '../music/random';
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

const SEED = 4;

/** Render one question of `config` with a scripted mic; returns the mic and the question asked. */
function renderDrill<K extends Question['kind']>(config: DrillConfig & { kind: K }, mic = new ScriptedMic()) {
  const question = createQuestion(config, seededRng(SEED)) as Extract<Question, { kind: K }>;
  const view = render(
    <MemoryRouter>
      <MicContext.Provider value={mic}>
        <ProgressProvider initial={emptyProgress()}>
          <DrillRunner config={config} length={1} rng={seededRng(SEED)} />
        </ProgressProvider>
      </MicContext.Provider>
    </MemoryRouter>,
  );
  return { mic, question, view };
}

const feedback = () => screen.queryByRole('status');

describe('drills answered by playing into the mic', () => {
  it('reading: a played note answers, and an octave mistake is named', () => {
    const { mic, question } = renderDrill({ kind: 'read-fret', level: 1, input: 'mic' });
    act(() => mic.play(soundingOf(question.note) + 12));
    expect(feedback()).toHaveTextContent(/Not quite.*an octave too high/);
  });

  it('ear: the root played for bearings is ignored, then the note answers', () => {
    const { mic, question } = renderDrill({ kind: 'ear-fret', level: 1, input: 'mic' });
    const root = midiAt(question.root);
    if (question.targetMidi !== root) {
      act(() => mic.play(root));
      expect(feedback()).toBeNull();
    }
    act(() => mic.play(question.targetMidi));
    expect(feedback()).toHaveTextContent(/^Correct/);
  });

  it('scale: a ringing note heard again is not a mistake', () => {
    const { mic, question } = renderDrill({ kind: 'scale-build', scales: ['major'], input: 'mic' });
    act(() => {
      mic.play(question.midis[0]);
      mic.play(question.midis[0]);
    });
    for (const midi of question.midis.slice(1)) act(() => mic.play(midi));
    expect(feedback()).toHaveTextContent(/Correct.*Clean run!/);
  });

  it('shows the verdict where the listening panel was, above the neck', () => {
    const { mic, question } = renderDrill({ kind: 'read-fret', level: 1, input: 'mic' });
    act(() => mic.play(soundingOf(question.note)));
    const verdict = feedback();
    const neck = screen.getByRole('img', { name: 'Where this note is played' });
    expect(verdict).not.toBeNull();
    expect(verdict!.compareDocumentPosition(neck) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getAllByRole('status')).toHaveLength(1);
  });

  it('reading: the neck is hidden while the mic listens', () => {
    renderDrill({ kind: 'read-fret', level: 1, input: 'mic' });
    expect(screen.queryByRole('button', { name: 'D string, open' })).toBeNull();
  });

  it('reading: tapping stands in while the mic is blocked, and stops when it listens', () => {
    const { mic } = renderDrill(
      { kind: 'read-fret', level: 1, input: 'mic' },
      new ScriptedMic({ status: 'denied' }),
    );
    expect(screen.getByText(/tap the note on the neck instead/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'D string, open' })).toBeEnabled();
    act(() => mic.setStatus('listening'));
    expect(screen.queryByRole('button', { name: 'D string, open' })).toBeNull();
    act(() => mic.setStatus('error'));
    fireEvent.click(screen.getByRole('button', { name: 'D string, open' }));
    expect(feedback()).toBeInTheDocument();
  });

  it('scale: tapping stands in while the mic is blocked', () => {
    renderDrill(
      { kind: 'scale-build', scales: ['major'], input: 'mic' },
      new ScriptedMic({ status: 'unsupported' }),
    );
    expect(screen.getByText(/tap each note on the neck instead/)).toBeInTheDocument();
    expect(screen.getByText(/Tap each note in order/)).toBeInTheDocument();
  });

  it('ear: tapping stands in while the mic is blocked', () => {
    renderDrill({ kind: 'ear-fret', level: 1, input: 'mic' }, new ScriptedMic({ status: 'error' }));
    expect(screen.getByText(/tap the second note on the neck instead/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'D string, open' })).toBeEnabled();
  });

  it('chord: tapping stands in while the mic is blocked', () => {
    renderDrill({ kind: 'chord-shape', level: 1, input: 'mic' }, new ScriptedMic({ status: 'denied' }));
    expect(screen.getByText(/tap each note of the shape on the neck instead/)).toBeInTheDocument();
    expect(screen.queryByRole('radiogroup', { name: 'The mic listens for' })).toBeNull();
  });

  it('stops listening once answered', () => {
    const { mic, question, view } = renderDrill({ kind: 'read-fret', level: 1, input: 'mic' });
    act(() => mic.play(soundingOf(question.note)));
    expect(feedback()).toHaveTextContent(/^Correct/);
    act(() => mic.play(soundingOf(question.note) + 1));
    expect(feedback()).toHaveTextContent(/^Correct/);
    view.unmount();
    expect(mic.listenerCount).toBe(0);
  });
});

describe('rhythm drills and the mic', () => {
  it('wait for the mic to listen before starting', () => {
    const mic = new ScriptedMic({ status: 'idle' });
    renderDrill({ kind: 'read-play', level: 1 }, mic);
    expect(screen.getByRole('button', { name: 'Start' })).toBeDisabled();
    act(() => mic.setStatus('listening'));
    expect(screen.getByRole('button', { name: 'Start' })).toBeEnabled();
  });

  it('say so when this browser cannot time notes from the mic', () => {
    renderDrill({ kind: 'read-play', level: 1 }, new ScriptedMic({ onsetsAvailable: false }));
    expect(screen.getByRole('alert')).toHaveTextContent('can’t time notes from the microphone');
    expect(screen.getByRole('button', { name: 'Start' })).toBeDisabled();
  });

  it('offer playing calibration only when the mic can time notes', () => {
    const render$ = (mic: ScriptedMic) =>
      render(
        <MemoryRouter>
          <MicContext.Provider value={mic}>
            <ProgressProvider initial={emptyProgress()}>
              <LatencyCalibration />
            </ProgressProvider>
          </MicContext.Provider>
        </MemoryRouter>,
      );
    const off = render$(new ScriptedMic({ status: 'idle' }));
    expect(screen.getByRole('button', { name: 'Calibrate playing' })).toBeDisabled();
    off.unmount();
    render$(new ScriptedMic());
    expect(screen.getByRole('button', { name: 'Calibrate playing' })).toBeEnabled();
  });
});

describe('input settings', () => {
  it('reach the mic that the app is given', () => {
    const mic = new ScriptedMic();
    const progress = emptyProgress();
    render(
      <MicContext.Provider value={mic}>
        <ProgressProvider
          initial={{
            ...progress,
            settings: { ...progress.settings, inputDeviceId: 'iface', inputChannel: 'input2' },
          }}
        >
          <span />
        </ProgressProvider>
      </MicContext.Provider>,
    );
    expect(mic.configured).toEqual([{ deviceId: 'iface', channel: 'input2' }]);
  });
});

describe('hearing the bass', () => {
  it('plays the input back while "Hear my bass" is on', () => {
    const { mic } = renderDrill({ kind: 'read-fret', level: 1, input: 'mic' });
    expect(mic.monitor).toBe(false);
    const hear = screen.getByRole('button', { name: 'Hear my bass' });
    expect(hear).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(hear);
    expect(mic.monitor).toBe(true);
    expect(hear).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/Use headphones/)).toBeInTheDocument();
    fireEvent.click(hear);
    expect(mic.monitor).toBe(false);
  });
});
