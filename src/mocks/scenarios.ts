const STORAGE_KEY = 'transaction-hub:mock-settings';

interface Scenario {
  label: string;
  description: string;
  /** Delay before the response is delivered. `matches` is set for transaction lists. */
  latencyMs: (matches?: number) => number;
  transactionList?: 'error';
  mutations?: 'unreachable' | 'unavailable' | 'first-response-lost';
  cancellation?: 'status-changed';
  withdrawals?:
    | 'methods-error'
    | 'quote-error'
    | 'limits-lowered'
    | 'quote-expired'
    | 'balance-changed'
    | 'method-unavailable';
}

const normalLatency = () => 350;

export const SCENARIOS = {
  default: {
    label: 'Default',
    description: 'Every request succeeds after a short delay.',
    latencyMs: normalLatency,
  },
  'slow-network': {
    label: 'Slow network',
    description: 'Every response takes three seconds.',
    latencyMs: () => 3000,
  },
  'uneven-latency': {
    label: 'Uneven latency',
    description: 'Transaction queries take longer the more transactions they match.',
    latencyMs: (matches) => (matches === undefined ? normalLatency() : 150 + matches * 60),
  },
  'list-error': {
    label: 'Transaction list error',
    description: 'GET /api/transactions answers 500.',
    latencyMs: normalLatency,
    transactionList: 'error',
  },
  'mutation-unreachable': {
    label: 'Connection lost before sending',
    description: 'POST requests fail before they reach the server.',
    latencyMs: normalLatency,
    mutations: 'unreachable',
  },
  'mutation-unavailable': {
    label: 'Service unavailable',
    description: 'POST requests answer 503 and are not processed.',
    latencyMs: normalLatency,
    mutations: 'unavailable',
  },
  'mutation-response-lost': {
    label: 'Connection lost before response',
    description:
      'The first POST after selecting this scenario is processed, but its response is lost.',
    latencyMs: normalLatency,
    mutations: 'first-response-lost',
  },
  'withdrawal-processing': {
    label: 'Withdrawal starts processing',
    description: 'A pending withdrawal moves to processing just before its cancellation arrives.',
    latencyMs: normalLatency,
    cancellation: 'status-changed',
  },
  'methods-error': {
    label: 'Payment methods error',
    description: 'Loading the payment methods for a withdrawal answers 500.',
    latencyMs: normalLatency,
    withdrawals: 'methods-error',
  },
  'quote-error': {
    label: 'Withdrawal quote error',
    description: 'Withdrawal quotes answer 500.',
    latencyMs: normalLatency,
    withdrawals: 'quote-error',
  },
  'limits-lowered': {
    label: 'Withdrawal limits lowered',
    description: 'The maximum of every payment method is 20% of the normal one.',
    latencyMs: normalLatency,
    withdrawals: 'limits-lowered',
  },
  'quote-expired': {
    label: 'Withdrawal quote expires',
    description:
      'Quotes are expired when the first withdrawal arrives. Later quotes have a fee that is 0.5 percentage points higher.',
    latencyMs: normalLatency,
    withdrawals: 'quote-expired',
  },
  'balance-changed': {
    label: 'Balance changes',
    description:
      'Another payment leaves the account just before the first withdrawal arrives. Half of the amount is still available.',
    latencyMs: normalLatency,
    withdrawals: 'balance-changed',
  },
  'method-unavailable': {
    label: 'Payment method stops working',
    description:
      'The payment method becomes unavailable just before the first withdrawal arrives. Reset the data to restore it.',
    latencyMs: normalLatency,
    withdrawals: 'method-unavailable',
  },
} satisfies Record<string, Scenario>;

export type ScenarioName = keyof typeof SCENARIOS;

interface MockSettings {
  scenario: ScenarioName;
  latencyMultiplier: number;
  mutationCount: number;
}

const DEFAULT_SETTINGS: MockSettings = {
  scenario: 'default',
  latencyMultiplier: 1,
  mutationCount: 0,
};

export function readSettings(): MockSettings {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<MockSettings>;
    const settings = { ...DEFAULT_SETTINGS, ...stored };
    if (settings.scenario in SCENARIOS) return settings;
  } catch {
    // broken settings, use the defaults
  }
  return DEFAULT_SETTINGS;
}

/** Changes the settings and restarts the scenario, so "first POST" counts from here. */
export function configureMockApi(
  changes: Partial<Pick<MockSettings, 'scenario' | 'latencyMultiplier'>>,
): void {
  saveSettings({ ...readSettings(), ...changes, mutationCount: 0 });
}

export function currentScenario(): Scenario {
  return SCENARIOS[readSettings().scenario];
}

/** Returns the number of this POST since the scenario was selected, starting at 1. */
export function countMutation(): number {
  const settings = readSettings();
  const mutationCount = settings.mutationCount + 1;
  saveSettings({ ...settings, mutationCount });
  return mutationCount;
}

function saveSettings(settings: MockSettings): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}
