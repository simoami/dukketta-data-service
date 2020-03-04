/**
 * toISOFormat returns a date string formatted for SQL in UTC. If no
 * date object parameter is supplied, it returns the current date.
 *
 * @param {Date} [date] - (Optional) Date object to format
 * @returns {string}
 */
export const toISOFormat = (date = new Date()): string => {
  const iso = date.toISOString()
  return iso.slice(0, 19).replace('T', ' ')
}
