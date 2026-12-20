const cats = [
  { label: 'Áo', search: 'áo', d: 'M30 12L5 28L17 45L28 38V90H72V38L83 45L95 28L70 12C62 24 38 24 30 12Z' },
  { label: 'Quần', search: 'quần', d: 'M28 10H72L80 92H60L50 40L40 92H20Z' },
  { label: 'Váy', search: 'váy', d: 'M38 10H62L60 35L85 90H15L40 35Z' },
  { label: 'Áo khoác', search: 'khoác', d: 'M32 8L10 25L6 80H22L26 45V92H74V45L78 80H94L90 25L68 8L50 30Z' },
];

export function Categories({ onPick }: { onPick: (search: string) => void }) {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-4 pt-12">
      <h2 className="section-title mb-8">Danh mục</h2>
      <div className="flex flex-wrap justify-center gap-5 sm:gap-10">
        {cats.map(c => (
          <button key={c.search} className="category-btn" onClick={() => onPick(c.search)}>
            <span className="category-icon">
              <svg width="34" height="34" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" aria-hidden="true"><path d={c.d} /></svg>
            </span>
            <span>{c.label}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
