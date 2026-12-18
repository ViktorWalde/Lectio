import { matchReaderPath, readerCommands } from './reader-url';

describe('matchReaderPath', () => {
  it('recognizes the work and the optional section', () => {
    expect(matchReaderPath(['ler', 'obra'])).toEqual({ workId: 'obra' });
    expect(matchReaderPath(['ler', 'obra', 'secao'])).toEqual({
      workId: 'obra',
      sectionId: 'secao',
    });
  });

  it('rejects anything else', () => {
    expect(matchReaderPath(['ler'])).toBeNull();
    expect(matchReaderPath(['trilhas', 'obra'])).toBeNull();
    expect(matchReaderPath(['ler', 'obra', 'secao', 'extra'])).toBeNull();
  });
});

describe('readerCommands', () => {
  it('builds the reader path, with the section only when there is one', () => {
    expect(readerCommands('obra')).toEqual(['/', 'ler', 'obra']);
    expect(readerCommands('obra', null)).toEqual(['/', 'ler', 'obra']);
    expect(readerCommands('obra', 'secao')).toEqual(['/', 'ler', 'obra', 'secao']);
  });
});
