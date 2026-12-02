import { describe, expect, it } from 'vitest';
import { isInteractiveControl, isTypingTarget } from './isTypingTarget';

describe('isTypingTarget', () => {
  it('is true for text inputs, textareas and selects', () => {
    expect(isTypingTarget(document.createElement('textarea'))).toBe(true);
    expect(isTypingTarget(document.createElement('select'))).toBe(true);
    const input = document.createElement('input');
    expect(isTypingTarget(input)).toBe(true);
  });

  it('is true for contenteditable elements', () => {
    const div = document.createElement('div');
    div.contentEditable = 'true';
    // jsdom does not compute isContentEditable, so define it the way browsers report it.
    Object.defineProperty(div, 'isContentEditable', { value: true });
    expect(isTypingTarget(div)).toBe(true);
  });

  it('is true for radios and sliders, which use the arrow keys themselves', () => {
    for (const type of ['radio', 'range']) {
      const input = document.createElement('input');
      input.type = type;
      expect(isTypingTarget(input)).toBe(true);
    }
  });

  it('is false for checkboxes, buttons and ordinary elements', () => {
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    expect(isTypingTarget(checkbox)).toBe(false);
    expect(isTypingTarget(document.createElement('button'))).toBe(false);
    expect(isTypingTarget(document.body)).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });
});

describe('isInteractiveControl', () => {
  it('is true for buttons, links and elements inside them', () => {
    const button = document.createElement('button');
    const icon = document.createElement('span');
    button.append(icon);
    const link = document.createElement('a');
    link.href = '/';
    expect(isInteractiveControl(button)).toBe(true);
    expect(isInteractiveControl(icon)).toBe(true);
    expect(isInteractiveControl(link)).toBe(true);
  });

  it('is false for plain elements and SVG nodes', () => {
    expect(isInteractiveControl(document.body)).toBe(false);
    expect(isInteractiveControl(document.createElementNS('http://www.w3.org/2000/svg', 'g'))).toBe(
      false,
    );
  });
});
