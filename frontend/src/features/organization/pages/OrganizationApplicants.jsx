import './OrgDashboard.css';

export default function OrganizationApplicants() {
  return (
    <main className="section-container od-main">
      <div className="od-stack">
        <header className="od-card od-card-head">
          <h1 className="od-card-title">Applicants</h1>
          <p className="od-card-sub">Organization-side applicant management.</p>
        </header>
        <section className="od-card od-empty" role="status">
          <h2 className="od-empty-title">Applicant records unavailable</h2>
          <p className="od-empty-text">
            This repository does not contain a persistent applicant/application source that can be
            filtered by organization-owned opportunities. No applicant counts or fake records are shown.
          </p>
        </section>
      </div>
    </main>
  );
}
