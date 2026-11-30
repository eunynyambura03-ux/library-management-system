import { calculateFine, DEFAULT_FINE_RATE_PER_DAY } from './fine-calculator';

describe('calculateFine', () => {
  it('returns 0 when a book is returned on time (before the due date)', () => {
    const dueDate = new Date('2026-04-10T17:00:00.000Z');
    const returnDate = new Date('2026-04-08T12:00:00.000Z');

    expect(calculateFine(dueDate, returnDate, DEFAULT_FINE_RATE_PER_DAY)).toBe(0);
  });

  it('returns 0 when a book is returned at the exact due timestamp', () => {
    const dueDate = '2026-04-10T17:00:00.000Z';
    const returnDate = '2026-04-10T17:00:00.000Z';

    expect(calculateFine(dueDate, returnDate, 2.0)).toBe(0);
  });

  it('calculates the correct fine for a late return across multiple days', () => {
    const dueDate = new Date('2026-04-10T17:00:00.000Z');
    const returnDate = new Date('2026-04-13T17:00:00.000Z'); // 3 full days late

    expect(calculateFine(dueDate, returnDate, 1.5)).toBe(4.5);
  });

  it('rounds partial overdue days up to the next full day', () => {
    const dueDate = new Date('2026-04-10T17:00:00.000Z');
    const returnDate = new Date('2026-04-11T19:00:00.000Z'); // 1 day and 2 hours late -> 2 days

    expect(calculateFine(dueDate, returnDate, 2.25)).toBe(4.5);
  });

  it('uses the default daily rate when ratePerDay is omitted', () => {
    const dueDate = new Date('2026-04-10T00:00:00.000Z');
    const returnDate = new Date('2026-04-12T00:00:00.000Z');

    expect(calculateFine(dueDate, returnDate)).toBe(2 * DEFAULT_FINE_RATE_PER_DAY);
  });

  it('throws an error for invalid dates or negative fine rates', () => {
    expect(() =>
      calculateFine('not-a-date', new Date('2026-04-10T00:00:00.000Z'), 1.5),
    ).toThrow();
    expect(() =>
      calculateFine(
        new Date('2026-04-10T00:00:00.000Z'),
        new Date('2026-04-12T00:00:00.000Z'),
        -1,
      ),
    ).toThrow();
  });
});
