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

if (!('IntersectionObserver' in globalThis)) {
  Object.defineProperty(globalThis, 'IntersectionObserver', {
    configurable: true,
    value: class IntersectionObserverStub {
      readonly root = null;
      readonly rootMargin = '0px';
      readonly thresholds = [0];
      observe = noop;
      unobserve = noop;
      disconnect = noop;
      takeRecords = () => [];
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

// Older jsdom builds lack <dialog> modality; emulate just the open state and close event.
if (typeof HTMLDialogElement !== 'undefined' && !('showModal' in HTMLDialogElement.prototype)) {
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = true;
      },
    },
    close: {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = false;
        this.dispatchEvent(new Event('close'));
      },
    },
  });
}

// jsdom has no canvas implementation and logs "Not implemented" errors when
// asked for a context. Components must already cope with a null context.
Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
  configurable: true,
  value: () => null,
});

afterEach(() => {
  cleanup();
});
