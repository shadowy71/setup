'use client';

/** The pass page used to borrow the whole printer machine for its print
 *  affordance; the acrylic pass keeps only the action itself. */
export function PrintPassButton() {
  return (
    <button type="button" className="btn btn-secondary btn-md" onClick={() => window.print()}>
      Print or save pass
    </button>
  );
}
