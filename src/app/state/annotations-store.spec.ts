import { TestBed } from '@angular/core/testing';

import { buildWork, loadWork, provideContent } from '../testing/content-fixtures';
import { provideMemoryStorage } from '../testing/platform-fixtures';
import { AnnotationsStore } from './annotations-store';

const docA = buildWork({ id: 'a', sections: 2, blocksPerSection: 3 });
const docB = buildWork({ id: 'b', sections: 2, blocksPerSection: 3 });

describe('AnnotationsStore: caderno de várias obras', () => {
  let notes: AnnotationsStore;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideContent([docA, docB]), provideMemoryStorage()],
    });
    notes = TestBed.inject(AnnotationsStore);
    vi.useFakeTimers({ toFake: ['Date'] });
    await loadWork('a');
    vi.setSystemTime(1_000);
    notes.highlight('a-s0', docA.sections[0].blocks[1], 'amber');
    await loadWork('b');
    vi.setSystemTime(2_000);
    notes.highlight('b-s1', docB.sections[1].blocks[0], 'sage');
  });

  afterEach(() => vi.useRealTimers());

  const shown = () => notes.notebookItems().map((a) => a.blockId);

  it('por padrão mostra só a obra aberta', () => {
    expect(shown()).toEqual(['b-s1-b0']);
  });

  it('todas as obras, do grifo mais novo ao mais antigo; ou uma obra escolhida', () => {
    notes.setScope('all');
    expect(shown()).toEqual(['b-s1-b0', 'a-s0-b1']);
    notes.setScope('work:a');
    expect(shown()).toEqual(['a-s0-b1']);
    expect([...notes.annotatedWorkIds()].sort()).toEqual(['a', 'b']);
  });

  it('nota e remoção valem para o grifo de outra obra', () => {
    notes.setScope('all');
    notes.setNote('a-s0-b1', 'revisar', 'a');
    expect(notes.all().find((x) => x.blockId === 'a-s0-b1')?.note).toBe('revisar');
    notes.remove('a-s0-b1', 'a');
    expect(shown()).toEqual(['b-s1-b0']);
  });

  it('sem grifos na obra escolhida, volta a mostrar todas', () => {
    notes.setScope('work:a');
    notes.remove('a-s0-b1', 'a');
    expect(notes.scope()).toBe('all');
    expect(shown()).toEqual(['b-s1-b0']);
  });
});
