import { knownLicenses, licenseLabel, licenseTerms } from './licenses';
import { SOURCE_CATALOG } from './source-catalog';
import { SourceRecord, sourceUse, translationLicense } from './sources';

const source = (id: string): SourceRecord => {
  const found = SOURCE_CATALOG.find((s) => s.id === id);
  if (!found) throw new Error(`fonte ${id} fora do catálogo`);
  return found;
};

describe('licenças analisadas', () => {
  it('quem não deixa republicar também não deixa traduzir, e toda licença diz o que exige', () => {
    for (const terms of knownLicenses()) {
      if (!terms.republish) expect(terms.translate, terms.spdx).toBe(false);
      expect(terms.obligations.length, terms.spdx).toBeGreaterThan(0);
      expect(terms.url, terms.spdx).toMatch(/^https:\/\//);
    }
  });

  it('nome curto na interface: CC com espaços, o resto como está', () => {
    expect(licenseLabel('CC-BY-SA-3.0')).toBe('CC BY-SA 3.0');
    expect(licenseLabel('CC-BY-4.0')).toBe('CC BY 4.0');
    expect(licenseLabel('Apache-2.0')).toBe('Apache-2.0');
  });

  it('CompartilhaIgual exige publicar a tradução na mesma licença', () => {
    for (const terms of knownLicenses().filter((t) => t.shareAlike)) {
      expect(terms.obligations.join(' '), terms.spdx).toContain('mesma licença');
    }
  });
});

describe('catálogo de fontes', () => {
  it('ids únicos, licença analisada e evidência com link', () => {
    const ids = SOURCE_CATALOG.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of SOURCE_CATALOG) {
      expect(licenseTerms(s.license), `${s.id}: ${s.license}`).toBeDefined();
      expect(s.licenseEvidence, s.id).toMatch(/^https:\/\//);
      expect(s.licenseCheckedAt, s.id).toMatch(/^\d{4}-\d{2}$/);
    }
  });

  it('só traduz o que a licença permite; o resto vira obra autoral que cita a fonte', () => {
    const uses = Object.fromEntries(SOURCE_CATALOG.map((s) => [s.id, sourceUse(s)]));
    expect(uses).toEqual({
      cppreference: 'translate',
      'gnu-c-intro': 'translate',
      'cpp-core-guidelines': 'reference',
      'kotlin-docs': 'translate',
      'dev-java': 'reference',
      'oracle-java-tutorial': 'reference',
      'google-eng-practices': 'translate',
      'swe-at-google': 'reference',
      aosa: 'translate',
      arc42: 'translate',
    });
  });

  it('licença não confirmada na fonte fica como referência, mesmo que permita traduzir', () => {
    const devJava = source('dev-java');
    expect(licenseTerms(devJava.license)?.translate).toBe(true);
    expect(sourceUse(devJava)).toBe('reference');
    expect(sourceUse({ ...devJava, licenseConfirmed: true })).toBe('translate');
  });

  it('a tradução sai na licença do original; fonte de referência não tem tradução', () => {
    expect(translationLicense(source('cppreference'))).toBe('CC-BY-SA-3.0');
    expect(translationLicense(source('kotlin-docs'))).toBe('Apache-2.0');
    expect(translationLicense(source('swe-at-google'))).toBeNull();
    expect(sourceUse({ ...source('aosa'), license: 'LicenseRef-nunca-analisada' })).toBe(
      'reference',
    );
  });
});
