/**
 * RFC-4180 compliant CSV serializer with spreadsheet formula injection protection.
 */
const escapeCsvCell = (value) => {
  if (value === null || value === undefined) return '';
  let str = String(value);
  // Mitigate CSV formula injection (=, +, -, @, tab, CR)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const buildCsv = (headers, rows) => {
  const headerLine = headers.map((h) => escapeCsvCell(h.label)).join(',');
  const dataLines = rows.map((row) =>
    headers.map((h) => escapeCsvCell(typeof h.accessor === 'function' ? h.accessor(row) : row[h.accessor])).join(',')
  );
  return [headerLine, ...dataLines].join('\r\n');
};

module.exports = { buildCsv, escapeCsvCell };
