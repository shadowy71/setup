// Share the Explore/Market title treatment across event pages.
export default function EventsLayout({ children }) {
  return <div className="event-page-theme">{children}</div>;
}
