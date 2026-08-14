type EmptyModulePageProps = {
  eyebrow: string;
  title: string;
  description: string;
  status: string;
};

export function EmptyModulePage({
  eyebrow,
  title,
  description,
  status,
}: EmptyModulePageProps) {
  return (
    <section className="module-page">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p className="page-description">{description}</p>
      <div className="empty-panel">
        <span className="panel-status">{status}</span>
        <h2>This module is ready for its first vertical slice.</h2>
        <p>
          Its interface and route are in place. Persistent data is intentionally
          not connected yet.
        </p>
      </div>
    </section>
  );
}
