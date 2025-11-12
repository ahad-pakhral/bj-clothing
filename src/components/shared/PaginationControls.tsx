
'use client';

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';

interface PaginationControlsProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export function PaginationControls({ currentPage, totalPages, onPageChange, className }: PaginationControlsProps) {
  if (totalPages <= 1) {
    return null;
  }

  const getPageNumbers = () => {
    const pageNumbers = [];
    const MAX_PAGES_SHOWN = 5;

    if (totalPages <= MAX_PAGES_SHOWN) {
      for (let i = 1; i <= totalPages; i++) {
        pageNumbers.push(i);
      }
    } else {
      let startPage = Math.max(1, currentPage - 2);
      let endPage = Math.min(totalPages, currentPage + 2);

      if (currentPage <= 3) {
        startPage = 1;
        endPage = MAX_PAGES_SHOWN;
      }

      if (currentPage > totalPages - 3) {
        startPage = totalPages - MAX_PAGES_SHOWN + 1;
        endPage = totalPages;
      }
      
      if (startPage > 1) {
          pageNumbers.push(1, -1); // -1 represents an ellipsis
      }
      
      for(let i = startPage; i <= endPage; i++) {
          pageNumbers.push(i);
      }

      if (endPage < totalPages) {
          pageNumbers.push(-1, totalPages);
      }
    }
    return pageNumbers;
  };
  
  const pageNumbers = getPageNumbers();

  return (
    <Pagination className={className}>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious 
            href="#"
            onClick={(e) => { e.preventDefault(); onPageChange(currentPage - 1); }}
            aria-disabled={currentPage === 1}
            className={currentPage === 1 ? 'pointer-events-none opacity-50' : ''}
          />
        </PaginationItem>
        {pageNumbers.map((page, index) => (
          <PaginationItem key={index}>
            {page === -1 ? (
              <PaginationEllipsis />
            ) : (
              <PaginationLink 
                href="#"
                isActive={currentPage === page}
                onClick={(e) => { e.preventDefault(); onPageChange(page); }}
              >
                {page}
              </PaginationLink>
            )}
          </PaginationItem>
        ))}
        <PaginationItem>
          <PaginationNext 
            href="#"
            onClick={(e) => { e.preventDefault(); onPageChange(currentPage + 1); }}
            aria-disabled={currentPage === totalPages}
            className={currentPage === totalPages ? 'pointer-events-none opacity-50' : ''}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
