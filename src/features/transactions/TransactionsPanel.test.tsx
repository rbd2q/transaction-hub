import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { configureMockApi } from '@/mocks/scenarios';

async function renderApp() {
  const user = userEvent.setup();
  render(<App />);
  await screen.findByRole('table', { name: 'Transactions' });
  return user;
}

const rows = () =>
  within(screen.getByRole('table', { name: 'Transactions' }))
    .getAllByRole('row')
    .slice(1);

describe('TransactionsPanel', () => {
  it('filters by type and status', async () => {
    const user = await renderApp();

    await user.selectOptions(screen.getByLabelText('Type'), 'withdrawal');
    await user.selectOptions(screen.getByLabelText('Status'), 'pending');

    expect(await screen.findByText('1–3 of 3')).toBeVisible();
    for (const row of rows()) {
      expect(row).toHaveTextContent('Withdrawal');
      expect(row).toHaveTextContent('Pending');
    }
  });

  it('searches and offers to clear filters when nothing matches', async () => {
    const user = await renderApp();

    await user.type(screen.getByLabelText('Search transactions'), 'no such transaction');
    expect(await screen.findByText('No transactions found')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(await screen.findByText('1–10 of 32')).toBeVisible();
  });

  it('moves between pages and returns to the first one when a filter changes', async () => {
    const user = await renderApp();

    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByText('11–20 of 32')).toBeVisible();

    await user.selectOptions(screen.getByLabelText('Type'), 'deposit');
    expect(await screen.findByText(/^1–10 of/)).toBeVisible();
  });

  it('opens the details of a transaction', async () => {
    const user = await renderApp();

    await user.click(screen.getByRole('button', { name: 'Hartley Insurance' }));

    const details = within(await screen.findByRole('dialog', { name: 'Transaction details' }));
    expect(await details.findByText('Annual policy')).toBeVisible();
    expect(details.getByText('Pending')).toBeVisible();
  });

  it('offers a retry when the list cannot be loaded', async () => {
    configureMockApi({ scenario: 'list-error' });
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByText('Transactions could not be loaded.')).toBeVisible();

    configureMockApi({ scenario: 'default' });
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('table', { name: 'Transactions' })).toBeVisible();
  });
});
