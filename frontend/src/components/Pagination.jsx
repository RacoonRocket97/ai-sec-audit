// Previous / Next pagination driven by the API "meta" object.
export default function Pagination({ meta, onPageChange }) {
  if (!meta || meta.totalPages <= 1) return null;
  const { page, totalPages, total } = meta;
  return (
    <nav className="pagination" aria-label="Pagination">
      <button type="button" className="btn btn-secondary btn-small" disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}>
        Previous
      </button>
      <span>
        Page {page} of {totalPages} <span className="text-muted">({total} total)</span>
      </span>
      <button type="button" className="btn btn-secondary btn-small" disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}>
        Next
      </button>
    </nav>
  );
}
