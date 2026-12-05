import { getTiling } from '@/lib/tilings';
import { COLOR_SCHEMES } from '@/lib/permalink';
import { TilingState } from '@/types/tiling';

function chooseDifferent<T>(values: readonly T[], current: T): T {
  if (!values.length) throw new Error('Cannot randomize an empty list of options.');
  const alternatives = values.filter((value) => value !== current);
  const choices = alternatives.length ? alternatives : values;
  return choices[Math.floor(Math.random() * choices.length)];
}

export function randomizeTiling(state: TilingState): Partial<TilingState> {
  let patternParams = { ...state.patternParams };
  for (const control of getTiling(state.currentTiling).controls) {
    if (control.kind === 'select') {
      const current = patternParams[control.key] ?? control.defaultValue;
      const value = chooseDifferent(control.options.map((option) => option.value), current);
      patternParams = { ...patternParams, [control.key]: value };
    } else {
      const values = Array.from(
        { length: Math.round((control.max - control.min) / control.step) + 1 },
        (_, index) => Number((control.min + index * control.step).toFixed(10))
      );
      const current = patternParams[control.key] ?? control.defaultValue;
      const value = chooseDifferent(values, current);
      patternParams = { ...patternParams, [control.key]: value };
    }
  }
  return {
    colorScheme: chooseDifferent(COLOR_SCHEMES, state.colorScheme),
    patternParams,
  };
}
