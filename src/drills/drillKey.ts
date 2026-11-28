import type { DrillConfig } from './questions';

/** Stable key for storing practice stats per drill and level. */
export function drillKey(config: DrillConfig): string {
  const base =
    config.kind === 'scale-degree' || config.kind === 'scale-build'
      ? `${config.kind}:${[...config.scales].sort().join('+')}`
      : `${config.kind}:${config.level}`;
  // Playing on the bass is a different skill from tapping, so it gets its own stats.
  return 'input' in config && config.input === 'mic' ? `${base}:mic` : base;
}
