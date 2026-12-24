function formatDateDdMmYyyy(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = d.getUTCFullYear();
  return `${dd}.${mm}.${yyyy}`;
}

function metaDisplay(meta) {
  if (!meta || !meta.ok) {
    return { version: '—', date: '—' };
  }
  return {
    version: meta.version || '—',
    date: meta.releaseDateDisplay || formatDateDdMmYyyy(meta.releaseDate) || '—',
  };
}

module.exports = { formatDateDdMmYyyy, metaDisplay };