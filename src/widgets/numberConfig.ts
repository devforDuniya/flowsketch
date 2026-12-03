import type { WidgetSpec } from './types';

export interface NumberConfig {
  min: number;
  max: number;
  step: number;
  value: number;
}

/**
 * Makes any Number widget settings usable, whatever their source (an old or
 * hand-edited file can hold anything the schema allows): min and max are
 * swapped if reversed (and widened if equal), a non-positive step becomes 1,
 * and the starting value is clamped into the range.
 */
export function normalizeNumberConfig(
  spec: Pick<WidgetSpec, 'min' | 'max' | 'step' | 'value'>,
): NumberConfig {
  let min = spec.min ?? 0;
  let max = spec.max ?? 100;
  if (min > max) [min, max] = [max, min];
  if (min === max) max = min + 1;
  const step = spec.step !== undefined && spec.step > 0 ? spec.step : 1;
  const value = Math.min(max, Math.max(min, spec.value ?? min));
  return { min, max, step, value };
}

/** Why a proposed change to a Number widget's settings is invalid, or null if it's fine. */
export function numberConfigProblem(config: NumberConfig): string | null {
  if (config.min >= config.max) return 'Min must be less than max.';
  if (config.step <= 0) return 'Step must be greater than 0.';
  if (config.value < config.min || config.value > config.max)
    return 'Start must be between min and max.';
  return null;
}
