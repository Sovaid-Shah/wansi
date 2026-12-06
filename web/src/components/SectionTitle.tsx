export function SectionTitle({
  eyebrow,
  title,
  subtitle,
  align = "center",
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: "center" | "left";
}) {
  const center = align === "center";
  return (
    <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      {eyebrow && <p className="eyebrow mb-3 text-gold-text">{eyebrow}</p>}
      <h2 className="text-[34px] text-ink md:text-[44px]">{title}</h2>
      {center && (
        <div className="ornament mt-4" aria-hidden>
          <svg width="8" height="8" viewBox="0 0 8 8">
            <path d="M4 0 8 4 4 8 0 4Z" fill="currentColor" />
          </svg>
        </div>
      )}
      {subtitle && <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">{subtitle}</p>}
    </div>
  );
}
