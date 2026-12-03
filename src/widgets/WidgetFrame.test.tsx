import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStores } from '../test/resetStores';
import { WidgetFrame } from './WidgetFrame';

beforeEach(resetStores);

function frameFor(spec: Parameters<typeof WidgetFrame>[0]['spec']) {
  const { container } = render(<WidgetFrame nodeId="n" spec={spec} title="Widget" />);
  const frame = container.querySelector('iframe');
  if (!frame) throw new Error('no iframe');
  return frame;
}

describe('WidgetFrame', () => {
  it('never lazy-loads app widgets, so ones that start off-screen still emit their values', () => {
    for (const type of ['calculator', 'number', 'text', 'display', 'chart', 'html'] as const) {
      expect(frameFor({ type }).hasAttribute('loading')).toBe(false);
    }
  });

  it('lazy-loads third-party pages', () => {
    expect(frameFor({ type: 'url', url: 'https://example.com/' }).getAttribute('loading')).toBe(
      'lazy',
    );
  });

  it('sandboxes built-in apps to scripts only, and custom apps without same-origin access', () => {
    expect(frameFor({ type: 'calculator' }).getAttribute('sandbox')).toBe('allow-scripts');
    expect(frameFor({ type: 'html', html: '<p>x</p>' }).getAttribute('sandbox')).not.toContain(
      'allow-same-origin',
    );
  });

  it('renders an explanation instead of an iframe for a URL it refuses', () => {
    const { container } = render(
      <WidgetFrame
        nodeId="n"
        spec={{ type: 'url', url: 'http://insecure.example' }}
        title="Widget"
      />,
    );
    expect(container.querySelector('iframe')).toBeNull();
    expect(container).toHaveTextContent('Only https:// pages can be embedded.');
  });
});
