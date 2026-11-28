import { useEffect } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { emptyProgress, type Progress } from '../progress/progress';
import { ProgressProvider } from '../progress/ProgressContext';
import { useProgress } from '../progress/useProgress';
import { InputSettings } from './InputSettings';

const seen: { latest?: Progress } = {};
function Spy() {
  const { progress } = useProgress();
  useEffect(() => {
    seen.latest = progress;
  }, [progress]);
  return null;
}

function renderWith(settings: Partial<Progress['settings']> = {}) {
  const initial = { ...emptyProgress(), settings: { ...emptyProgress().settings, ...settings } };
  render(
    <ProgressProvider initial={initial}>
      <InputSettings />
      <Spy />
    </ProgressProvider>,
  );
}

describe('InputSettings', () => {
  it('starts on the default input and saves a change', async () => {
    renderWith();
    const device = screen.getByLabelText('Input device');
    expect(device).toHaveValue('');
    expect(screen.queryByLabelText('Bass is plugged into')).not.toBeInTheDocument();
    expect(screen.getByText(/Turn on the microphone once/)).toBeInTheDocument();
    await userEvent.selectOptions(device, '');
    expect(seen.latest?.settings.inputDeviceId).toBe('');
  });

  it('keeps showing a saved input that is not connected, and the saved input choice', async () => {
    renderWith({ inputDeviceId: 'scarlett', inputChannel: 'input2' });
    expect(screen.getByLabelText('Input device')).toHaveValue('scarlett');
    expect(screen.getByRole('option', { name: 'Saved input (not connected)' })).toBeInTheDocument();
    const channel = screen.getByLabelText('Bass is plugged into');
    expect(channel).toHaveValue('input2');
    await userEvent.selectOptions(channel, 'input1');
    expect(seen.latest?.settings.inputChannel).toBe('input1');
  });
});
