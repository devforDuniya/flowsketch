import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { useScrollToHash } from './useScrollToHash';

function Page() {
  useScrollToHash();
  return <section id="target">Target</section>;
}

function renderAt(url: string) {
  const scroll = vi.fn();
  Element.prototype.scrollIntoView = scroll;
  render(
    <MemoryRouter initialEntries={[url]}>
      <Page />
    </MemoryRouter>,
  );
  return scroll;
}

describe('useScrollToHash', () => {
  it('scrolls to the section named in the URL', () => {
    expect(renderAt('/#target')).toHaveBeenCalledOnce();
  });

  it('does nothing without a hash, for unknown ids, or for malformed escapes', () => {
    expect(renderAt('/')).not.toHaveBeenCalled();
    expect(renderAt('/#missing')).not.toHaveBeenCalled();
    expect(renderAt('/#%E0')).not.toHaveBeenCalled();
  });
});
