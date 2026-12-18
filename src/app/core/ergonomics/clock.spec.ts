import { formatClock } from './clock';

describe('formatClock', () => {
  it('formats minutes and seconds with two digits', () => {
    expect(formatClock(20 * 60)).toBe('20:00');
    expect(formatClock(125)).toBe('02:05');
    expect(formatClock(-3)).toBe('00:00');
  });
});
