import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AccountMenu } from '../components/AccountMenu';
import { CloudContext, signInErrorMessage, type CloudState } from './useCloud';

function renderMenu(state: CloudState) {
  const signIn = vi.fn();
  const signOut = vi.fn();
  render(
    <CloudContext.Provider value={{ state, signIn, signOut }}>
      <AccountMenu />
    </CloudContext.Provider>,
  );
  return { signIn, signOut };
}

describe('AccountMenu', () => {
  it('offers sign-in and shows why the last attempt failed', async () => {
    const { signIn } = renderMenu({
      kind: 'signed-out',
      message: 'Your browser blocked the sign-in window.',
    });
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(signIn).toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('blocked');
  });

  it('disables the button while signing in', () => {
    renderMenu({ kind: 'signing-in' });
    expect(screen.getByRole('button', { name: 'Signing in…' })).toBeDisabled();
  });

  it('shows the account, sync status and sign-out', async () => {
    const { signOut } = renderMenu({ kind: 'signed-in', name: 'Ana Silva', status: 'saved' });
    const avatar = screen.getByRole('button', { name: /Account: Ana Silva\. Saved to your account/ });
    expect(avatar).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(avatar);
    expect(screen.getByText('Signed in as Ana Silva')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(signOut).toHaveBeenCalled();
  });

  it('explains a sync problem', async () => {
    renderMenu({
      kind: 'signed-in',
      name: 'Ana',
      status: 'error',
      message: 'Couldn’t save to your account.',
    });
    await userEvent.click(screen.getByRole('button', { name: /Account: Ana/ }));
    expect(screen.getByText('Couldn’t save to your account.')).toBeInTheDocument();
  });
});

describe('signInErrorMessage', () => {
  it('stays quiet when the learner closes the popup', () => {
    expect(signInErrorMessage('auth/popup-closed-by-user')).toBeUndefined();
    expect(signInErrorMessage('auth/cancelled-popup-request')).toBeUndefined();
  });

  it('explains blocked popups, wrong domains and being offline', () => {
    expect(signInErrorMessage('auth/popup-blocked')).toMatch(/pop-ups/);
    expect(signInErrorMessage('auth/unauthorized-domain')).toMatch(/bass-base\.web\.app/);
    expect(signInErrorMessage('auth/network-request-failed')).toMatch(/offline/);
    expect(signInErrorMessage('auth/internal-error')).toMatch(/try again/);
  });
});
