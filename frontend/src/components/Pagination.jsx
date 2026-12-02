// Previous / Next buttons for lists that have many pages
import { ChevronLeft, ChevronRight } from "lucide-react";

function Pagination({ page, totalPages, onPageChange }) {
  // Nothing to show when there is only one page
  if (totalPages <= 1) return null;

  return (
    <div className="mt-6 flex items-center justify-center gap-4">
      <button
        className="btn-outline !px-4 !py-2"
        disabled={page <= 1}
        onClick={function () {
          onPageChange(page - 1);
        }}
      >
        <ChevronLeft size={16} /> Previous
      </button>
      <span className="text-sm text-muted">
        Page {page} of {totalPages}
      </span>
      <button
        className="btn-outline !px-4 !py-2"
        disabled={page >= totalPages}
        onClick={function () {
          onPageChange(page + 1);
        }}
      >
        Next <ChevronRight size={16} />
      </button>
    </div>
  );
}

export default Pagination;
