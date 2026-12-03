/** Compact native disclosure, usable without JavaScript. */
export function FilterDisclosure({ children, active = false, label = 'Filters' }) {
  return <details className="filter-disclosure">
    <summary className="filter-disclosure__summary">{label}{active ? <span className="filter-disclosure__active">Active</span> : null}</summary>
    <div className="filter-disclosure__content">{children}</div>
  </details>;
}
