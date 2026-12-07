import { beforeEach, describe, expect, it, vi } from 'vitest';

// A fresh module for every test: the loaded languages are cached inside it.
beforeEach(() => {
  vi.resetModules();
});

describe('setLang()', () => {
  it('lets the newest call win when an older language file loads later', async () => {
    const i18n = await import('../../src/i18n');
    const slow = i18n.setLang('ru'); // Starts loading the Russian file.
    await i18n.setLang('en'); // English is already loaded, so this one finishes first.
    await slow;
    expect(i18n.getLang()).toBe('en');
    expect(i18n.t('nav.today')).toBe(
      (await import('../../src/i18n/en.json')).default['nav.today' as keyof typeof import('../../src/i18n/en.json')],
    );
  });

  it('still switches to a language that loads on demand', async () => {
    const i18n = await import('../../src/i18n');
    await i18n.setLang('de');
    expect(i18n.getLang()).toBe('de');
  });
});
