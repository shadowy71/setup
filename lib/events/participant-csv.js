// Spreadsheet applications may interpret untrusted fields as formulas, even
// after whitespace/control characters. Prefix dangerous cells before quoting.
function cell(value) {
  let text = value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);
  if (/^[\s\u0000-\u001f]*[=+\-@]/u.test(text) || /^[\t\r\n]/u.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}
const columns = ['kind', 'id', 'user_id', 'username', 'display_name', 'status', 'name', 'college', 'note', 'custom_answers', 'created_at'];
export function participantCsv(rows) {
  return '\ufeff' + [columns.join(','), ...rows.map((row) => columns.map((key) => cell(row[key])).join(','))].join('\r\n') + '\r\n';
}
