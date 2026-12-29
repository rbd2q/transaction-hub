import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { configureMockApi } from '@/mocks/scenarios';

async function reviewCardWithdrawal() {
  const user = userEvent.setup();
  render(<App />);

  const balance = within(await screen.findByRole('region', { name: 'Balance summary' }));
  await balance.findByText('$196,242.55');

  await user.click(screen.getByRole('button', { name: 'Withdraw' }));
  const dialog = within(screen.getByRole('dialog', { name: 'Withdraw money' }));

  const card = await dialog.findByRole('option', { name: /Debit card.*3308/ });
  await user.selectOptions(dialog.getByLabelText('Payment method'), card);
  await user.type(dialog.getByLabelText('Amount (USD)'), '100');
  await dialog.findByText('$98.50');

  await user.click(dialog.getByRole('button', { name: 'Continue' }));
  const confirm = await dialog.findByRole('button', { name: 'Confirm withdrawal' });

  return { user, dialog, balance, confirm };
}

describe('WithdrawalDialog', () => {
  it('preserves the form on Back and shows the confirmed withdrawal in the transaction list', async () => {
    const { user, dialog } = await reviewCardWithdrawal();

    expect(dialog.getByText('$1.50')).toBeVisible();
    expect(dialog.getByText('$98.50')).toBeVisible();

    await user.click(dialog.getByRole('button', { name: 'Back' }));

    expect(dialog.getByLabelText('From account')).toHaveValue('acc_operating');
    expect(dialog.getByLabelText('Payment method')).toHaveValue('card');
    expect(dialog.getByLabelText('Amount (USD)')).toHaveValue('100');

    await user.click(dialog.getByRole('button', { name: 'Continue' }));
    await user.click(await dialog.findByRole('button', { name: 'Confirm withdrawal' }));

    expect(await dialog.findByText('$98.50 is on its way')).toBeVisible();
    const reference = dialog.getByText(/^Reference TX-\d+$/).textContent?.replace('Reference ', '');

    await user.click(dialog.getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const table = screen.getByRole('table', { name: 'Transactions' });
    expect(table).toHaveTextContent(`${reference} · Withdrawal`);
  });

  it('debits the balance only once when the first response is lost', async () => {
    configureMockApi({ scenario: 'mutation-response-lost' });
    const { user, balance, confirm, dialog } = await reviewCardWithdrawal();

    await user.click(confirm);

    expect(await dialog.findByText('$98.50 is on its way')).toBeVisible();
    expect(balance.getByText('$196,142.55')).toBeVisible();
  });

  it('requires a new confirmation after the fee changes', async () => {
    configureMockApi({ scenario: 'quote-expired' });
    const { user, dialog, balance, confirm } = await reviewCardWithdrawal();

    await user.click(confirm);

    expect(await dialog.findByRole('alert')).toHaveTextContent('expired');
    expect(await dialog.findByText('$98.00')).toBeVisible();

    const continueButton = dialog.getByRole('button', { name: 'Continue' });
    await waitFor(() => expect(continueButton).toBeEnabled());
    await user.click(continueButton);

    expect(await dialog.findByText('Review withdrawal')).toBeVisible();
    expect(dialog.getByText('$2.00')).toBeVisible();
    expect(balance.getByText('$196,242.55')).toBeVisible();

    await user.click(dialog.getByRole('button', { name: 'Confirm withdrawal' }));

    expect(await dialog.findByText('$98.00 is on its way')).toBeVisible();
  });

  it('refreshes the available balance without discarding the entered amount', async () => {
    configureMockApi({ scenario: 'balance-changed' });
    const { user, dialog, balance, confirm } = await reviewCardWithdrawal();

    await user.click(confirm);

    expect(await dialog.findByRole('alert')).toHaveTextContent('balance changed');
    expect(await dialog.findByText('$50.00 available')).toBeVisible();
    expect(await balance.findByText('$50.00')).toBeVisible();

    expect(dialog.getByLabelText('Payment method')).toHaveValue('card');
    expect(dialog.getByLabelText('Amount (USD)')).toHaveValue('100');
  });

  it('clears only the payment method when it becomes unavailable', async () => {
    configureMockApi({ scenario: 'method-unavailable' });
    const { user, dialog, confirm } = await reviewCardWithdrawal();

    await user.click(confirm);

    expect(await dialog.findByRole('alert')).toHaveTextContent('no longer available');
    await waitFor(() =>
      expect(dialog.getByRole('option', { name: /Debit card.*3308/ })).toBeDisabled(),
    );

    expect(dialog.getByLabelText('Payment method')).toHaveValue('');
    expect(dialog.getByLabelText('From account')).toHaveValue('acc_operating');
    expect(dialog.getByLabelText('Amount (USD)')).toHaveValue('100');
  });
});
