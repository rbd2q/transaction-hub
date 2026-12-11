# API

All requests and responses use JSON. Times are ISO 8601 in UTC.

## Money

Amounts are integers in the smallest unit of the currency, together with the currency code.

| Currency | Decimals | Example                                                |
| -------- | -------- | ------------------------------------------------------ |
| `USD`    | 2        | `{ "amountMinor": 1234, "currency": "USD" }` is $12.34 |
| `JPY`    | 0        | `{ "amountMinor": 1234, "currency": "JPY" }` is ¥1,234 |

## Errors

An error response means that the request wasn't processed. Every error has the same shape. `code` is stable. `message` is in plain English and safe to show to users.

```json
{
  "error": {
    "code": "INSUFFICIENT_FUNDS",
    "message": "The source account doesn't have enough available funds.",
    "details": { "availableMinor": 4100000, "currency": "USD" }
  }
}
```

## Accounts

### GET /api/accounts

Returns all accounts of the customer.

```json
[
  {
    "id": "acc_operating",
    "name": "Operating",
    "maskedNumber": "•••• 4821",
    "currency": "USD",
    "availableBalance": { "amountMinor": 19624255, "currency": "USD" }
  }
]
```

### GET /api/accounts/:id/balance

| Field                | Meaning                                               |
| -------------------- | ----------------------------------------------------- |
| `accountId`          | The account                                           |
| `available`          | Money that can be spent now                           |
| `pendingWithdrawals` | Withdrawals with the status `pending` or `processing` |
| `totalDeposits`      | Completed deposits                                    |
| `totalWithdrawals`   | Completed withdrawals                                 |

A withdrawal reduces `available` as soon as it is created. If it fails or is cancelled, the money becomes
available again. Deposits count once they are completed. Internal transfers change `available`, but aren't
part of the deposit and withdrawal totals.

Errors: `404 ACCOUNT_NOT_FOUND`.

## Transactions

A transaction has a `type` (`deposit`, `withdrawal`, `internal_transfer`) and a `status` (`pending`,
`processing`, `completed`, `failed`, `cancelled`). All fields are described in
`src/domain/transaction.ts`.

### GET /api/transactions

Newest first. Transfers are listed for both accounts.

| Query parameter | Required | Meaning                                            |
| --------------- | -------- | -------------------------------------------------- |
| `accountId`     | yes      | The account                                        |
| `type`          | no       | One transaction type                               |
| `status`        | no       | One transaction status                             |
| `search`        | no       | Part of the reference, counterparty or description |
| `page`          | no       | Starts at 1                                        |
| `pageSize`      | no       | 10 by default, 50 at most                          |

```json
{ "items": [], "page": 1, "pageSize": 10, "totalItems": 0, "totalPages": 0 }
```

Errors: `404 ACCOUNT_NOT_FOUND`.

### GET /api/transactions/:id

Returns one transaction. Errors: `404 TRANSACTION_NOT_FOUND`.

### POST /api/transactions/:id/cancel

Cancels a pending withdrawal and returns the updated transaction. Requires an `Idempotency-Key` header.
The request body is ignored.

| Error                             | Meaning                                                              |
| --------------------------------- | -------------------------------------------------------------------- |
| `404 TRANSACTION_NOT_FOUND`       | There is no such transaction                                         |
| `409 TRANSACTION_STATUS_CONFLICT` | The withdrawal isn't pending. `details.currentStatus` has its status |
| `422 TRANSACTION_NOT_CANCELLABLE` | The transaction isn't a withdrawal                                   |

### POST /api/transfers

Moves money between two accounts of the customer and returns the new transaction with the status
`completed`. Requires an `Idempotency-Key` header.

```json
{
  "sourceAccountId": "acc_operating",
  "destinationAccountId": "acc_reserve",
  "amount": { "amountMinor": 250000, "currency": "USD" },
  "memo": "Monthly reserve"
}
```

| Error                         | Meaning                                                           |
| ----------------------------- | ----------------------------------------------------------------- |
| `404 ACCOUNT_NOT_FOUND`       | One of the accounts doesn't exist                                 |
| `422 SAME_ACCOUNT`            | Both accounts are the same                                        |
| `422 CURRENCY_MISMATCH`       | The accounts or the amount use different currencies               |
| `422 INVALID_AMOUNT`          | The amount isn't a positive integer                               |
| `422 MEMO_TOO_LONG`           | The memo has more than 140 characters                             |
| `422 TRANSFER_LIMIT_EXCEEDED` | Above the limit in `details.limitMinor`: $50,000.00 or ¥5,000,000 |
| `422 INSUFFICIENT_FUNDS`      | More than `details.availableMinor`                                |

## Withdrawals

A withdrawal moves money out of an account through a payment method.

### GET /api/accounts/:id/withdrawal-methods

Returns the payment methods of the account. The list is empty for accounts that can't make withdrawals. All
fields are described in `src/domain/withdrawal.ts`.

```json
[
  {
    "id": "card",
    "name": "Debit card •••• 3308",
    "feeBasisPoints": 150,
    "minimum": { "amountMinor": 1000, "currency": "USD" },
    "maximum": { "amountMinor": 500000, "currency": "USD" },
    "estimatedArrival": "Within 30 minutes",
    "isAvailable": true
  }
]
```

Fee rates, limits and availability can change at any time. Errors: `404 ACCOUNT_NOT_FOUND`.

### GET /api/accounts/:id/withdrawal-quote

Calculates the fee for one withdrawal. Nothing is reserved and no money moves.

| Query parameter | Meaning                             |
| --------------- | ----------------------------------- |
| `methodId`      | The payment method                  |
| `amountMinor`   | What the customer wants to take out |

```json
{
  "token": "eyJhY2NvdW50SWQiOi...",
  "amount": { "amountMinor": 12500, "currency": "USD" },
  "fee": { "amountMinor": 188, "currency": "USD" },
  "netAmount": { "amountMinor": 12312, "currency": "USD" },
  "expiresAt": "2026-12-09T10:32:00.000Z"
}
```

- The fee is part of the amount. The account is charged `amount`, and the customer receives `netAmount`.
- The fee is `amount × feeBasisPoints ÷ 10,000`, rounded to the smallest unit of the currency. Half a unit is
  rounded up.
- Both limits are allowed amounts. They apply to `amount`, not to `netAmount`.
- A quote keeps its fee for two minutes. Until then it can be used more than once.

| Error                     | Meaning                                                                 |
| ------------------------- | ----------------------------------------------------------------------- |
| `404 ACCOUNT_NOT_FOUND`   | The account doesn't exist                                               |
| `404 METHOD_NOT_FOUND`    | The account doesn't have this payment method                            |
| `409 METHOD_UNAVAILABLE`  | The payment method can't be used right now                              |
| `422 INVALID_AMOUNT`      | The amount isn't a positive integer                                     |
| `422 AMOUNT_OUT_OF_RANGE` | Outside the limits in `details.minimumMinor` and `details.maximumMinor` |
| `422 INSUFFICIENT_FUNDS`  | More than `details.availableMinor`                                      |

### POST /api/withdrawals

Creates a withdrawal with the status `pending`. Requires an `Idempotency-Key` header.

```json
{ "quoteToken": "eyJhY2NvdW50SWQiOi..." }
```

```json
{
  "transaction": {
    "id": "txn_1048",
    "reference": "TX-10048",
    "type": "withdrawal",
    "status": "pending"
  },
  "fee": { "amountMinor": 188, "currency": "USD" },
  "netAmount": { "amountMinor": 12312, "currency": "USD" },
  "estimatedArrival": "Within 30 minutes"
}
```

The example shortens `transaction`, which is a complete transaction. The server checks everything again at this
point, so all errors of the quote are possible, and these:

| Error               | Meaning                                 |
| ------------------- | --------------------------------------- |
| `409 QUOTE_EXPIRED` | The quote is too old. Request a new one |
| `422 INVALID_QUOTE` | The token doesn't belong to a quote     |

## Idempotency keys

All POST endpoints require an `Idempotency-Key` header with a unique value, such as a UUID.

- The first successful result is stored with the key. Sending the same request with the same key returns
  that result again and changes nothing.
- The same key with a different request is rejected with `409 IDEMPOTENCY_KEY_REUSED`.
- Rejected requests aren't stored, so the key can be used again after an error.
- A request without a key is rejected with `400 IDEMPOTENCY_KEY_REQUIRED`.

## Network scenarios

Choose a scenario in the **Mock API** panel. In tests, call `configureMockApi({ scenario: '...' })` from
`src/mocks/scenarios.ts`. Scenarios behave the same way every time.

| Name                     | Behaviour                                                                                                                    |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| `default`                | Every request succeeds after a short delay                                                                                   |
| `slow-network`           | Every response takes three seconds                                                                                           |
| `uneven-latency`         | Transaction queries take longer the more transactions they match                                                             |
| `list-error`             | `GET /api/transactions` answers 500                                                                                          |
| `mutation-unreachable`   | POST requests fail before they reach the server                                                                              |
| `mutation-unavailable`   | POST requests answer `503 SERVICE_UNAVAILABLE` and aren't processed                                                          |
| `mutation-response-lost` | The first POST after selecting the scenario is processed, but its response is lost                                           |
| `withdrawal-processing`  | A pending withdrawal moves to processing just before its cancellation arrives                                                |
| `methods-error`          | Loading the payment methods for a withdrawal answers 500                                                                     |
| `quote-error`            | Withdrawal quotes answer 500                                                                                                 |
| `limits-lowered`         | The maximum of every payment method is 20% of the normal one, also for quotes                                                |
| `quote-expired`          | Quotes are expired when the first withdrawal arrives. Later quotes have a fee that is 0.5 percentage points higher           |
| `balance-changed`        | Another payment leaves the account just before the first withdrawal arrives. Half of the requested amount is still available |
| `method-unavailable`     | The payment method becomes unavailable just before the first withdrawal arrives. Reset the data to restore it                |

`latencyMultiplier` scales all delays. The test setup uses 0. To start again, use **Reset data** in the
panel or call `resetDatabase()` from `src/mocks/store.ts`.
