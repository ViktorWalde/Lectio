import { CATALOG } from './catalog';
import { GLOSSARY } from './glossary';
import { PALETTES } from './palettes';
import { LEARNING_TRACKS } from './tracks';

/** Licenças aceitas pelo seed (database/02-seed.sql). */
const SEEDED_SPDX = ['CC-BY-SA-4.0', 'CC-BY-4.0', 'CC0-1.0', 'MIT'];

describe('demo catalog integrity', () => {
  it('has unique work ids and slugs', () => {
    expect(new Set(CATALOG.map((w) => w.id)).size).toBe(CATALOG.length);
    expect(new Set(CATALOG.map((w) => w.slug)).size).toBe(CATALOG.length);
  });

  it('has globally unique section and block ids (they become DOM ids and annotation keys)', () => {
    const sections = CATALOG.flatMap((w) => w.sections.map((s) => s.id));
    const blocks = CATALOG.flatMap((w) => w.sections.flatMap((s) => s.blocks.map((b) => b.id)));
    expect(new Set(sections).size).toBe(sections.length);
    expect(new Set(blocks).size).toBe(blocks.length);
  });

  it('gives every work at least one section with at least one block', () => {
    for (const w of CATALOG) {
      expect(w.sections.length, w.id).toBeGreaterThan(0);
      for (const s of w.sections) expect(s.blocks.length, s.id).toBeGreaterThan(0);
    }
  });

  it('only uses licenses that exist in the database seed', () => {
    for (const w of CATALOG) {
      if (w.licenseCode !== null) expect(SEEDED_SPDX, w.id).toContain(w.licenseCode);
    }
  });

  it('não atribui texto de demonstração a terceiros: sem licença nem fonte externa', () => {
    for (const w of CATALOG.filter((w) => w.licenseCode === null)) {
      expect(w.sourceUrl, w.id).toBeNull();
      expect(w.author, w.id).toBe('Texto de demonstração');
      expect(w.attribution, w.id).toMatch(/^Texto de demonstração/);
    }
  });

  it('only links glossary terms that are defined', () => {
    const linked = CATALOG.flatMap((w) =>
      w.sections.flatMap((s) =>
        s.blocks.flatMap((b) => (b.segments ?? []).map((seg) => seg.glossaryTerm)),
      ),
    ).filter((t): t is string => Boolean(t));
    expect(linked.length).toBeGreaterThan(0);
    for (const term of linked) expect(GLOSSARY[term], term).toBeDefined();
  });

  it('keys glossary entries by their own term', () => {
    for (const [key, entry] of Object.entries(GLOSSARY)) expect(entry.term).toBe(key);
  });
});

describe('learning tracks integrity', () => {
  it('points every step at an existing work and section of that work', () => {
    for (const track of LEARNING_TRACKS) {
      for (const step of track.steps) {
        const work = CATALOG.find((w) => w.id === step.workId);
        expect(work, `${track.id} → ${step.workId}`).toBeDefined();
        expect(
          work?.sections.some((s) => s.id === step.sectionId),
          `${track.id} → ${step.sectionId}`,
        ).toBe(true);
      }
    }
  });

  it('numbers steps 1..n without gaps', () => {
    for (const track of LEARNING_TRACKS) {
      expect(track.steps.map((s) => s.linearOrder)).toEqual(track.steps.map((_, i) => i + 1));
    }
  });
});

describe('palettes', () => {
  it('defines the four ergonomic palettes without pure white or pure black', () => {
    expect(PALETTES.map((p) => p.id)).toEqual([
      'amber_paper',
      'papyrus',
      'deep_amber',
      'night_sepia',
    ]);
    for (const p of PALETTES) {
      for (const c of [p.bg, p.surface, p.text]) {
        expect(c.toUpperCase()).not.toBe('#FFFFFF');
        expect(c.toUpperCase()).not.toBe('#000000');
      }
    }
  });
});
