import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { configureMockApi } from '@/mocks/scenarios';

async function openTransferDialog() {
  const user = userEvent.setup();
  render(<App />);
  const openButton = screen.getByRole('button', { name: 'New transfer' });
  await screen.findByRole('button', { name: /Operating/ });
  await user.click(openButton);
  const dialog = within(screen.getByRole('dialog', { name: 'New internal transfer' }));
  return { user, dialog };
}

describe('TransferDialog', () => {
  it('sends a transfer and shows a receipt', async () => {
    const { user, dialog } = await openTransferDialog();

    await user.selectOptions(dialog.getByLabelText('To'), 'acc_reserve');
    await user.type(dialog.getByLabelText('Amount (USD)'), '250.75');
    await user.click(dialog.getByRole('button', { name: 'Send transfer' }));

    expect(await screen.findByText('$250.75 sent to Reserve')).toBeVisible();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New transfer' })).toHaveFocus();
  });

  it('should show validation errors', async () => {
    const { user, dialog } = await openTransferDialog();

    await user.type(dialog.getByLabelText('Amount (USD)'), '10.999');
    await user.click(dialog.getByRole('button', { name: 'Send transfer' }));

    expect(await dialog.findByText('Choose an account.')).toBeVisible();
    expect(
      await dialog.findByText('Enter an amount above zero with up to 2 decimals.'),
    ).toBeVisible();
  });

  it('shows why the server rejected a transfer', async () => {
    const { user, dialog } = await openTransferDialog();

    await user.selectOptions(dialog.getByLabelText('To'), 'acc_reserve');
    await user.type(dialog.getByLabelText('Amount (USD)'), '50,000.01');
    await user.click(dialog.getByRole('button', { name: 'Send transfer' }));

    expect(await dialog.findByRole('alert')).toHaveTextContent(
      'A single transfer can be up to $50,000.00.',
    );
  });

  it('shows a message when the service is unavailable', async () => {
    configureMockApi({ scenario: 'mutation-unavailable' });
    const { user, dialog } = await openTransferDialog();

    await user.selectOptions(dialog.getByLabelText('To'), 'acc_reserve');
    await user.type(dialog.getByLabelText('Amount (USD)'), '10');
    await user.click(dialog.getByRole('button', { name: 'Send transfer' }));

    expect(await dialog.findByRole('alert')).toHaveTextContent('temporarily unavailable');
  });

  it('confirms before closing with unsaved input', async () => {
    const { user, dialog } = await openTransferDialog();

    await user.type(dialog.getByLabelText('Amount (USD)'), '10');
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Keep editing' }));
    expect(dialog.getByLabelText('Amount (USD)')).toHaveValue('10');

    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Discard' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
