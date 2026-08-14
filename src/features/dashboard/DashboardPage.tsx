export function DashboardPage() {
  return (
    <section className="module-page">
      <p className="eyebrow">Overview</p>
      <h1>Good evening.</h1>
      <p className="page-description">
        Your private workspace is set up and ready for the first real workflow.
      </p>
      <div className="dashboard-grid">
        <article className="summary-card">
          <span>Notes</span>
          <strong>—</strong>
          <p>Persistence arrives with the Notes vertical slice.</p>
        </article>
        <article className="summary-card">
          <span>Tasks</span>
          <strong>—</strong>
          <p>Task planning will follow a working Notes foundation.</p>
        </article>
        <article className="summary-card">
          <span>Privacy</span>
          <strong>Local</strong>
          <p>Data never leaves this device without an explicit export.</p>
        </article>
      </div>
    </section>
  );
}
