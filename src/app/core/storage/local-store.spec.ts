import { AnnotationRecord, ReadingProgressRecord } from '../models';
import {
  STORAGE_KEYS,
  readJson,
  sanitizeAnnotations,
  sanitizeCompletedSteps,
  sanitizeProgressMap,
  writeJson,
} from './local-store';

const progress: ReadingProgressRecord = {
  workId: 'cpp23-moderno',
  percent: 40,
  lastSectionId: 'cpp-s2',
  lastBlockId: 'cpp-b5',
  scrollY: 900,
  scrollRatio: 0.4,
  updatedAt: 1,
};

const annotation: AnnotationRecord = {
  id: 'cpp23-moderno:cpp-b1',
  workId: 'cpp23-moderno',
  sectionId: 'cpp-s1',
  blockId: 'cpp-b1',
  tone: 'sage',
  bookmarked: true,
  note: '',
  excerpt: 'Projetar sistemas…',
  updatedAt: 1,
};

describe('readJson / writeJson', () => {
  beforeEach(() => localStorage.clear());

  it('round-trips a value through localStorage', () => {
    writeJson(STORAGE_KEYS.progress, { [progress.workId]: progress });
    expect(readJson(STORAGE_KEYS.progress, sanitizeProgressMap)).toEqual({
      [progress.workId]: progress,
    });
  });

  it('falls back to the sanitizer default on corrupted JSON', () => {
    localStorage.setItem(STORAGE_KEYS.annotations, '{not json');
    expect(readJson(STORAGE_KEYS.annotations, sanitizeAnnotations)).toEqual([]);
  });

  it('uses versioned lectio.* keys', () => {
    expect(Object.values(STORAGE_KEYS).every((k) => /^lectio\.v\d+\./.test(k))).toBe(true);
  });
});

describe('migração do progresso v1 → v2', () => {
  const V1 = 'lectio.v1.progress';
  const v1Record = { ...progress, spreadIndex: 3 };

  beforeEach(() => localStorage.clear());

  it('traz o progresso salvo em v1, sem spreadIndex, e apaga a chave antiga', () => {
    localStorage.setItem(V1, JSON.stringify({ [progress.workId]: v1Record }));
    expect(readJson(STORAGE_KEYS.progress, sanitizeProgressMap)).toEqual({
      [progress.workId]: progress,
    });
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.progress)!)).toEqual({
      [progress.workId]: progress,
    });
    expect(localStorage.getItem(V1)).toBeNull();
  });

  it('a chave atual vence a antiga', () => {
    const current = { ...progress, lastBlockId: 'cpp-b9' };
    localStorage.setItem(V1, JSON.stringify({ [progress.workId]: v1Record }));
    writeJson(STORAGE_KEYS.progress, { [progress.workId]: current });
    expect(readJson(STORAGE_KEYS.progress, sanitizeProgressMap)[progress.workId]).toEqual(current);
  });

  it('v1 corrompido não derruba a leitura nem é apagado', () => {
    localStorage.setItem(V1, '{not json');
    expect(readJson(STORAGE_KEYS.progress, sanitizeProgressMap)).toEqual({});
    expect(localStorage.getItem(V1)).toBe('{not json');
  });
});

describe('sanitizers', () => {
  it('drops progress records with a wrong shape or a mismatched key', () => {
    const out = sanitizeProgressMap({
      [progress.workId]: progress,
      other: progress,
      broken: { workId: 'broken', percent: 'x' },
    });
    expect(Object.keys(out)).toEqual([progress.workId]);
  });

  it('drops fields that are not part of the current progress format', () => {
    const out = sanitizeProgressMap({ [progress.workId]: { ...progress, spreadIndex: 4, x: 1 } });
    expect(out[progress.workId]).toEqual(progress);
  });

  it('clamps progress percent to 0–100', () => {
    const out = sanitizeProgressMap({ [progress.workId]: { ...progress, percent: 180 } });
    expect(out[progress.workId].percent).toBe(100);
  });

  it('keeps only well-formed annotations with a known tone', () => {
    expect(sanitizeAnnotations([annotation, { ...annotation, tone: 'neon' }, null, 3])).toEqual([
      annotation,
    ]);
    expect(sanitizeAnnotations({ not: 'an array' })).toEqual([]);
  });

  it('keeps only completed track steps', () => {
    expect(sanitizeCompletedSteps({ 'a:1': true, 'a:2': false, 'a:3': 'yes' })).toEqual({
      'a:1': true,
    });
  });
});
