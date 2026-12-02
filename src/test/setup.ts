import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// jsdom doesn't implement these browser APIs; minimal stand-ins let components mount.
const noop = (): undefined => undefined;

if (!('ResizeObserver' in globalThis)) {
  Object.defineProperty(globalThis, 'ResizeObserver', {
    configurable: true,
    value: class ResizeObserverStub {
      observe = noop;
      unobserve = noop;
      disconnect = noop;
    },
  });
}

const pointerCaptureStubs = {
  setPointerCapture: noop,
  releasePointerCapture: noop,
  hasPointerCapture: () => false,
};
for (const [name, value] of Object.entries(pointerCaptureStubs)) {
  if (!(name in Element.prototype)) {
    Object.defineProperty(Element.prototype, name, { configurable: true, value });
  }
}

afterEach(() => {
  cleanup();
});
