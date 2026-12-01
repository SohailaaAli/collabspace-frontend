export const startupModuleTimeoutMs = 20_000;

export async function loadStartupModule<T>(load: () => Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(
          () => reject(new Error('Startup module timed out')),
          startupModuleTimeoutMs,
        );
      }),
      load(),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
