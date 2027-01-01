import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

// there is no server to connect to
vi.mock('socket.io-client', () => ({
  io: () => ({ on: vi.fn<() => void>(), close: vi.fn<() => void>() }),
}));
