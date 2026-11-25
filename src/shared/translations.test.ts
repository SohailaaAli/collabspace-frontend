import { describe, expect, it } from 'vitest';
import { translations } from './translations';

describe('translation encoding', () => {
  it('keeps Arabic script in every translated label', () => {
    for (const [key, value] of Object.entries(translations.ar)) {
      expect(value, key).toMatch(/\p{Script=Arabic}/u);
      expect(value, key).not.toMatch(/[?\uFFFD]/u);
    }
  });

  it('preserves French accents and rejects replacement runs in the dictionary', () => {
    for (const [key, value] of Object.entries(translations.fr)) {
      expect(value, key).not.toMatch(/\?{2,}|\uFFFD|\u00C3.|\u00C2./u);
    }

    expect(translations.fr.createdTasks).toBe('T\u00E2ches cr\u00E9\u00E9es');
    expect(translations.fr.dashboardEmpty).toBe(
      'Aucune donn\u00E9e de tableau de bord re\u00E7ue.',
    );
  });
});
