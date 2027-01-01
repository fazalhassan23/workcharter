import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

// jsdom has the dialog element but cannot open or close it
HTMLDialogElement.prototype.showModal = function showModal() {
  this.open = true;
};
HTMLDialogElement.prototype.close = function close() {
  this.open = false;
  this.dispatchEvent(new Event('close'));
};

// there is no server to connect to
vi.mock('socket.io-client', () => ({
  io: () => ({ on: vi.fn<() => void>(), close: vi.fn<() => void>() }),
}));
