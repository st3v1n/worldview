import { AsyncValue } from './async-value';

describe('AsyncValue', () => {
  it('sets the value and clears loading on success', async () => {
    const subject = new AsyncValue<number>();

    await subject.run(async () => 42);

    expect(subject.value()).toBe(42);
    expect(subject.error()).toBeNull();
    expect(subject.loading()).toBe(false);
  });

  it('captures the error message of a failed run', async () => {
    const subject = new AsyncValue<number>();

    await subject.run(async () => {
      throw new Error('offline');
    });

    expect(subject.error()).toBe('offline');
    expect(subject.value()).toBeNull();
    expect(subject.loading()).toBe(false);
  });

  it('falls back to a generic message for non-Error failures', async () => {
    const subject = new AsyncValue<number>();

    await subject.run(() => Promise.reject('boom'));

    expect(subject.error()).toBe('Request failed');
  });

  it('ignores a stale result that resolves after a newer run', async () => {
    const subject = new AsyncValue<string>();
    let resolveFirst: (value: string) => void = () => {};
    const first = subject.run(
      () => new Promise<string>((resolve) => (resolveFirst = resolve)),
    );

    await subject.run(async () => {
      await Promise.resolve();
      return 'second';
    });
    resolveFirst('first');
    await first;

    expect(subject.value()).toBe('second');
  });

  it('discards an in-flight result after reset', async () => {
    const subject = new AsyncValue<string>();
    const pending = subject.run(async () => 'late');

    subject.reset();
    await pending;

    expect(subject.value()).toBeNull();
  });
});
