import type { DrillConfig } from './questions';

/** Stable key for storing practice stats per drill and level. */
export function drillKey(config: DrillConfig): string {
  if (config.kind === 'scale-degree' || config.kind === 'scale-build') {
    return `${config.kind}:${[...config.scales].sort().join('+')}`;
  }
  return `${config.kind}:${config.level}`;
}
