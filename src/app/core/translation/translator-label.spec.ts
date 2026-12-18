import { languageName, translatorLabel, untranslatedNotice } from './translator-label';

describe('rótulo do ícone do tradutor', () => {
  const ptToEn = { source: 'pt', target: 'en' };

  it('diz o que o clique faz em cada fase', () => {
    expect(translatorLabel('off', ptToEn, 0)).toBe(
      'Traduzir para o inglês com o tradutor do navegador',
    );
    expect(translatorLabel('downloading', ptToEn, 40)).toBe(
      'Baixando o tradutor do navegador (40%)',
    );
    expect(translatorLabel('translating', ptToEn, 100)).toBe('Traduzindo para o inglês…');
    expect(translatorLabel('on', ptToEn, 100)).toBe('Ver o original em português');
    expect(translatorLabel('on', { source: 'en', target: 'pt' }, 100)).toBe(
      'Ver o original em inglês',
    );
  });

  it('idioma desconhecido fica sem nome', () => {
    expect(languageName('es')).toBe('');
    expect(languageName(undefined)).toBe('');
  });

  it('conta os trechos que ficaram no original', () => {
    expect(untranslatedNotice(0)).toBeNull();
    expect(untranslatedNotice(1)).toBe('Um trecho ficou no original.');
    expect(untranslatedNotice(3)).toBe('3 trechos ficaram no original.');
  });
});
