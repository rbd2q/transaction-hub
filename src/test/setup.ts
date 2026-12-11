import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest';
import { configureMockApi } from '@/mocks/scenarios';
import { server } from '@/mocks/server';
import { resetDatabase } from '@/mocks/store';

// 1s default is too short on a busy machine
configure({ asyncUtilTimeout: 5000 });

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));

beforeEach(() => {
  localStorage.clear();
  resetDatabase();
  configureMockApi({ scenario: 'default', latencyMultiplier: 0 });
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
});

afterAll(() => server.close());
