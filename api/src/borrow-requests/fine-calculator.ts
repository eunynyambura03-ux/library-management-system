export const DEFAULT_FINE_RATE_PER_DAY = 1.5;

const MS_PER_DAY = 1000 * 60 * 60 * 24;

function parseValidDate(value: Date | string, label: string): Date {
  const parsed = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid ${label} provided to calculateFine.`);
  }
  return parsed;
}

/**
 * Pure function that calculates an overdue return fine.
 * Any partial day past the due date counts as a full late day,
 * rounded to 2 decimal places. On-time or early returns yield 0.
 */
export function calculateFine(
  dueDate: Date | string,
  returnDate: Date | string,
  ratePerDay: number = DEFAULT_FINE_RATE_PER_DAY,
): number {
  if (!Number.isFinite(ratePerDay) || ratePerDay < 0) {
    throw new Error('ratePerDay must be a non-negative finite number.');
  }

  const due = parseValidDate(dueDate, 'dueDate');
  const returned = parseValidDate(returnDate, 'returnDate');

  const diffMs = returned.getTime() - due.getTime();
  if (diffMs <= 0) {
    return 0;
  }

  const daysLate = Math.ceil(diffMs / MS_PER_DAY);
  return Math.round(daysLate * ratePerDay * 100) / 100;
}
