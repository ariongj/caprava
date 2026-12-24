export function SparkleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M12 0c.6 6.4 5.6 11.4 12 12-6.4.6-11.4 5.6-12 12-.6-6.4-5.6-11.4-12-12C6.4 11.4 11.4 6.4 12 0Z" fill="currentColor" />
    </svg>
  );
}

export function SectionTitle({ title, text, as: Tag = "h2" }: { title: string; text?: string; as?: "h1" | "h2" }) {
  return (
    <header className="section-title">
      <Tag>{title}</Tag>
      {text && <p className="lead">{text}</p>}
    </header>
  );
}
