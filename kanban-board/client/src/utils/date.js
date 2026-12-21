// Due dates are stored as UTC midnight (e.g. 2030-01-15T00:00:00.000Z).
// We only ever work with the "YYYY-MM-DD" part so the day never shifts with time zones.

export const toInputDate = (iso) => (iso ? iso.slice(0, 10) : '');

export const formatDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : '';

// "YYYY-MM-DD" for the user's local today
const today = () => new Date().toLocaleDateString('en-CA');

export const isOverdue = (iso, status) =>
  Boolean(iso) && status !== 'done' && toInputDate(iso) < today();
