'use client';

import { Button } from '@/components/ui/button';

/**
 * Tiny Client Component boundary so print-triggering `onClick` can live on a
 * page (e.g. the receipt detail page) that is otherwise a Server Component.
 */
export function PrintButton() {
  return (
    <Button variant="secondary" onClick={() => window.print()}>
      Print Receipt
    </Button>
  );
}
