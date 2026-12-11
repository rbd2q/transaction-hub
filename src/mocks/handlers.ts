import { HttpResponse, delay, http } from 'msw';
import {
  TRANSACTION_STATUSES,
  TRANSACTION_TYPES,
  type CreateTransferInput,
} from '@/domain/transaction';
import type { CreateWithdrawalInput } from '@/domain/withdrawal';
import { countMutation, currentScenario, readSettings } from './scenarios';
import {
  ApiFailure,
  cancelTransaction,
  createTransfer,
  getBalance,
  getTransaction,
  listAccounts,
  listTransactions,
  runIdempotent,
  startProcessing,
} from './service';
import { readDatabase, writeDatabase, type MockDatabase } from './store';
import {
  STANDARD_TERMS,
  createWithdrawal,
  disableQuotedMethod,
  listWithdrawalMethods,
  quoteWithdrawal,
  spendQuotedFunds,
  type WithdrawalTerms,
} from './withdrawals';

async function waitForNetwork(matches?: number) {
  await delay(currentScenario().latencyMs(matches) * readSettings().latencyMultiplier);
}

/** The result is computed when the request arrives. Latency only delays its delivery. */
function evaluate<T>(execute: (database: MockDatabase) => T) {
  try {
    const database = readDatabase();
    const result = execute(database);
    writeDatabase(database);
    return { result, response: HttpResponse.json(result as object) };
  } catch (error) {
    if (!(error instanceof ApiFailure)) throw error;
    const { status, code, message, details } = error;
    return { response: HttpResponse.json({ error: { code, message, details } }, { status }) };
  }
}

async function respondToMutation<T>(execute: (database: MockDatabase) => T) {
  const { mutations } = currentScenario();
  const mutationNumber = countMutation();

  if (mutations === 'unreachable') {
    await waitForNetwork();
    return HttpResponse.error();
  }
  if (mutations === 'unavailable') {
    await waitForNetwork();
    const message = 'The service is temporarily unavailable. Please try again.';
    return HttpResponse.json(
      { error: { code: 'SERVICE_UNAVAILABLE', message, details: {} } },
      { status: 503 },
    );
  }

  const { response } = evaluate(execute);
  await waitForNetwork();
  if (mutations === 'first-response-lost' && mutationNumber === 1) return HttpResponse.error();
  return response;
}

function serverError(message: string) {
  return HttpResponse.json(
    { error: { code: 'INTERNAL_ERROR', message, details: {} } },
    { status: 500 },
  );
}

function withdrawalTerms(): WithdrawalTerms {
  const { withdrawals } = currentScenario();
  if (withdrawals === 'limits-lowered') return { ...STANDARD_TERMS, maximumFactor: 0.2 };
  if (withdrawals === 'quote-expired' && readSettings().mutationCount > 0) {
    return { ...STANDARD_TERMS, additionalFeeBasisPoints: 50, edition: 2 };
  }
  return STANDARD_TERMS;
}

/** Things that happen on the server just before the first withdrawal of a scenario arrives. */
function changeServerState(quoteToken: string) {
  if (readSettings().mutationCount > 0) return;
  const { withdrawals } = currentScenario();
  if (withdrawals === 'balance-changed') {
    evaluate((database) => spendQuotedFunds(database, quoteToken));
  }
  if (withdrawals === 'method-unavailable') {
    evaluate((database) => disableQuotedMethod(database, quoteToken));
  }
}

function oneOf<T extends string>(allowed: readonly T[], value: string | null): T | null {
  return allowed.find((candidate) => candidate === value) ?? null;
}

export const handlers = [
  http.get('/api/accounts', async () => {
    const { response } = evaluate(listAccounts);
    await waitForNetwork();
    return response;
  }),

  http.get<{ id: string }>('/api/accounts/:id/balance', async ({ params }) => {
    const { response } = evaluate((database) => getBalance(database, params.id));
    await waitForNetwork();
    return response;
  }),

  http.get('/api/transactions', async ({ request }) => {
    const query = new URL(request.url).searchParams;
    const { result, response } = evaluate((database) =>
      listTransactions(database, {
        accountId: query.get('accountId') ?? '',
        type: oneOf(TRANSACTION_TYPES, query.get('type')),
        status: oneOf(TRANSACTION_STATUSES, query.get('status')),
        search: query.get('search') ?? '',
        page: Number(query.get('page')) || 1,
        pageSize: Number(query.get('pageSize')) || 10,
      }),
    );
    await waitForNetwork(result?.totalItems);

    if (currentScenario().transactionList === 'error') {
      return serverError('Transactions could not be loaded.');
    }
    return response;
  }),

  http.get<{ id: string }>('/api/transactions/:id', async ({ params }) => {
    const { response } = evaluate((database) => getTransaction(database, params.id));
    await waitForNetwork();
    return response;
  }),

  http.post<never, CreateTransferInput>('/api/transfers', async ({ request }) => {
    const idempotencyKey = request.headers.get('Idempotency-Key');
    const input = await request.json();
    return respondToMutation((database) =>
      runIdempotent(database, idempotencyKey, `transfer:${JSON.stringify(input)}`, () =>
        createTransfer(database, input),
      ),
    );
  }),

  http.get<{ id: string }>('/api/accounts/:id/withdrawal-methods', async ({ params }) => {
    const { response } = evaluate((database) =>
      listWithdrawalMethods(database, params.id, withdrawalTerms()),
    );
    await waitForNetwork();
    if (currentScenario().withdrawals === 'methods-error') {
      return serverError('Payment methods could not be loaded.');
    }
    return response;
  }),

  http.get<{ id: string }>('/api/accounts/:id/withdrawal-quote', async ({ params, request }) => {
    const query = new URL(request.url).searchParams;
    const { response } = evaluate((database) =>
      quoteWithdrawal(
        database,
        {
          accountId: params.id,
          methodId: query.get('methodId') ?? '',
          amountMinor: Number(query.get('amountMinor')),
        },
        withdrawalTerms(),
      ),
    );
    await waitForNetwork();
    if (currentScenario().withdrawals === 'quote-error') {
      return serverError('The fee could not be calculated.');
    }
    return response;
  }),

  http.post<never, CreateWithdrawalInput>('/api/withdrawals', async ({ request }) => {
    const idempotencyKey = request.headers.get('Idempotency-Key');
    const { quoteToken } = await request.json();
    changeServerState(quoteToken);
    return respondToMutation((database) =>
      runIdempotent(database, idempotencyKey, `withdrawal:${quoteToken}`, () =>
        createWithdrawal(database, quoteToken, withdrawalTerms()),
      ),
    );
  }),

  http.post<{ id: string }>('/api/transactions/:id/cancel', ({ params, request }) => {
    const idempotencyKey = request.headers.get('Idempotency-Key');
    if (currentScenario().cancellation === 'status-changed') {
      evaluate((database) => startProcessing(database, params.id));
    }
    return respondToMutation((database) =>
      runIdempotent(database, idempotencyKey, `cancel:${params.id}`, () =>
        cancelTransaction(database, params.id),
      ),
    );
  }),
];
