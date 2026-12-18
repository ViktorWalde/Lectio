import { CATALOG } from '../data/catalog';
import {
  annotationsForWork,
  removeAnnotation,
  setAnnotationNote,
  upsertHighlight,
} from './annotations';

const work = CATALOG[0];
const section = work.sections[0];
const block = section.blocks[0];
const base = { workId: work.id, sectionId: section.id, block };

describe('annotations', () => {
  it('creates a highlight at the top with a bounded excerpt', () => {
    const list = upsertHighlight([], { ...base, tone: 'amber', now: 1 });
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ id: `${work.id}:${block.id}`, tone: 'amber', note: '' });
    expect(list[0].excerpt.length).toBeLessThanOrEqual(140);
  });

  it('changes the tone of an existing highlight instead of duplicating it', () => {
    const once = upsertHighlight([], { ...base, tone: 'amber', now: 1 });
    const twice = upsertHighlight(once, { ...base, tone: 'sage', now: 2 });
    expect(twice).toHaveLength(1);
    expect(twice[0]).toMatchObject({ tone: 'sage', updatedAt: 2 });
  });

  it('edits notes and removes only the targeted block of the targeted work', () => {
    const other = { ...base, workId: 'other-work' };
    let list = upsertHighlight([], { ...base, tone: 'amber', now: 1 });
    list = upsertHighlight(list, { ...other, tone: 'sage', now: 1 });
    list = setAnnotationNote(list, { workId: work.id, blockId: block.id }, 'nota', 5);
    expect(annotationsForWork(list, work.id).get(block.id)?.note).toBe('nota');
    expect(annotationsForWork(list, 'other-work').get(block.id)?.note).toBe('');

    list = removeAnnotation(list, { workId: work.id, blockId: block.id });
    expect(list.map((a) => a.workId)).toEqual(['other-work']);
  });
});
