export default function EmptyState({ title, description }) {
  return (
    <section className="ad-empty">
      <div aria-hidden="true" className="ad-empty-icon">-</div>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
    </section>
  );
}
