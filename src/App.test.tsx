import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { App } from './App';

it('shows the balance summary of the selected account', async () => {
  const user = userEvent.setup();
  render(<App />);
  const summary = within(await screen.findByRole('region', { name: 'Balance summary' }));

  expect(await summary.findByText('$5,270.25')).toBeVisible();

  await user.click(screen.getByRole('button', { name: /Tokyo Branch/ }));
  const tokyo = within(await screen.findByRole('region', { name: 'Balance summary' }));
  expect(await tokyo.findByText('¥185,000')).toBeVisible();
});
