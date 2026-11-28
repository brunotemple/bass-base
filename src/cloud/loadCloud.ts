/** Loads the Firebase module (and SDK) once, on demand. */
export type CloudModule = typeof import('./firebase');

let modulePromise: Promise<CloudModule> | undefined;
let loadedModule: CloudModule | undefined;

export function loadCloud(): Promise<CloudModule> {
  modulePromise ??= import('./firebase').then(
    (module) => (loadedModule = module),
    (error: unknown) => {
      modulePromise = undefined; // Allow a retry after a network failure.
      throw error;
    },
  );
  return modulePromise;
}

/** The module if it has finished loading, so a click can use it without awaiting. */
export function loadedCloud(): CloudModule | undefined {
  return loadedModule;
}

/** Start downloading the SDK before the click, so the popup opens inside the gesture. */
export function preloadCloud(): void {
  loadCloud().catch(() => undefined);
}
