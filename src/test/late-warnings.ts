import { vi } from 'vitest';

/**
 * UI SDK reports a controlled component whose owner ignored a change one second after the
 * press. Runs `press`, waits past that second, and returns every warning UI SDK made.
 */
export async function uiSdkWarningsAfter(press: () => Promise<void>): Promise<string[]> {
  const strict = globalThis.__UI_SDK_STRICT__;
  // Strict mode throws inside the timer, where no test would be blamed; collect instead.
  globalThis.__UI_SDK_STRICT__ = false;
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    await press();
    await new Promise((resolve) => setTimeout(resolve, 1100));
    return warn.mock.calls.map((call) => String(call[0]));
  } finally {
    globalThis.__UI_SDK_STRICT__ = strict;
    warn.mockRestore();
  }
}
