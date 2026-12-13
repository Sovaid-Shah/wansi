/** Section heading. Left-aligned by default with the logo-pill marker; centred only where a section is a single statement. */
export function SectionTitle({
  title,
  subtitle,
  align = "left",
  action,
}: {
  title: string;
  subtitle?: string;
  align?: "center" | "left";
  action?: React.ReactNode;
}) {
  const center = align === "center";
  return (
    <div className={`flex gap-6 ${center ? "flex-col items-center text-center" : "items-end justify-between"}`}>
      <div className={center ? "max-w-2xl" : "max-w-xl"}>
        <h2 className="flex items-center gap-3 text-[34px] text-ink md:text-[44px]">
          {!center && <span className="pill-mark shrink-0" aria-hidden />}
          {title}
        </h2>
        {subtitle && <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
