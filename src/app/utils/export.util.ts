export function exportToCsv(filename: string, headers: string[], rows: string[][]): void {
  const escape = (value: string) => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const lines = [
    headers.map(escape).join(';'),
    ...rows.map(row => row.map(escape).join(';'))
  ];
  const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}
