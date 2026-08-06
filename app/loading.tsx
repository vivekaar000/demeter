export default function Loading() {
  return (
    <main className="loading-page" aria-busy="true" aria-live="polite">
      <span className="loading-sun" aria-hidden="true" />
      <p>Loading Demeter…</p>
    </main>
  );
}
