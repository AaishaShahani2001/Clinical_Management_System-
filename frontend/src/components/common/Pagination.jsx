import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

export default function Pagination({
  currentPage = 1,
  totalPages = 1,
  onPageChange,
  totalItems = 0,
  itemsPerPage = 10,
  className = "",
}) {
  // Do not render pagination when there are no pages.
  if (totalPages <= 0) {
    return null;
  }

  // Keep the displayed page within the valid range.
  const activePage = Math.min(Math.max(1, currentPage), totalPages);

  // Generate a maximum of five visible page numbers.
  const getPageNumbers = () => {
    const maxVisiblePages = 5;

    let startPage = Math.max(1, activePage - 2);
    let endPage = Math.min(
      totalPages,
      startPage + maxVisiblePages - 1
    );

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(
        1,
        endPage - maxVisiblePages + 1
      );
    }

    return Array.from(
      { length: endPage - startPage + 1 },
      (_, index) => startPage + index
    );
  };

  // Calculate the displayed record range.
  const startItem =
    totalItems === 0
      ? 0
      : (activePage - 1) * itemsPerPage + 1;

  const endItem = Math.min(
    activePage * itemsPerPage,
    totalItems
  );

  // Shared styles for navigation buttons.
  const buttonClass = `
    flex h-8 min-w-8 items-center justify-center
    rounded-md border border-divider bg-white
    text-muted transition-colors
    enabled:hover:bg-app-background
    disabled:cursor-not-allowed disabled:opacity-40
    focus-visible:outline-2 focus-visible:outline-offset-2
    focus-visible:outline-primary
  `;

  return (
    <div
      className={`
        flex flex-col items-center justify-between gap-4
        border-t border-divider pt-4
        sm:flex-row
        ${className}
      `}
    >
      {/* Records Information */}
      <p className="text-body text-muted">
        Showing{" "}
        <span className="font-medium text-body-text">
          {startItem}-{endItem}
        </span>{" "}
        of{" "}
        <span className="font-medium text-body-text">
          {totalItems}
        </span>{" "}
        results
      </p>

      {/* Pagination Controls */}
      <nav
        aria-label="Pagination"
        className="flex items-center gap-1"
      >
        {/* First Page */}
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={activePage === 1}
          aria-label="First page"
          className={buttonClass}
        >
          <ChevronsLeft size={16} aria-hidden="true" />
        </button>

        {/* Previous Page */}
        <button
          type="button"
          onClick={() => onPageChange(activePage - 1)}
          disabled={activePage === 1}
          aria-label="Previous page"
          className={buttonClass}
        >
          <ChevronLeft size={16} aria-hidden="true" />
        </button>

        {/* Page Numbers */}
        {getPageNumbers().map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            aria-label={`Page ${page}`}
            aria-current={
              activePage === page ? "page" : undefined
            }
            className={`
              flex h-8 min-w-8 items-center justify-center
              rounded-md border px-2
              text-body font-medium transition-colors
              focus-visible:outline-2 focus-visible:outline-offset-2
              focus-visible:outline-primary
              ${
                activePage === page
                  ? "border-primary bg-primary text-white"
                  : "border-divider bg-white text-muted hover:bg-app-background"
              }
            `}
          >
            {page}
          </button>
        ))}

        {/* Next Page */}
        <button
          type="button"
          onClick={() => onPageChange(activePage + 1)}
          disabled={activePage === totalPages}
          aria-label="Next page"
          className={buttonClass}
        >
          <ChevronRight size={16} aria-hidden="true" />
        </button>

        {/* Last Page */}
        <button
          type="button"
          onClick={() => onPageChange(totalPages)}
          disabled={activePage === totalPages}
          aria-label="Last page"
          className={buttonClass}
        >
          <ChevronsRight size={16} aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
}
