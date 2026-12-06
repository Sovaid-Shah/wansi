import Image from "next/image";

type Tone = "plum" | "ink" | "ivory";

/**
 * Wansi wordmark — traced from brand/source/logo-sheet.jpg. The flute-pill is the
 * "i"; never set the name in a typeface next to it. Keep clear space ≥ pill width.
 */
export function Logo({
  tone = "plum",
  height = 36,
  className = "",
  priority = false,
}: {
  tone?: Tone;
  height?: number;
  className?: string;
  priority?: boolean;
}) {
  const width = Math.round((height * 332) / 112);
  return (
    <Image
      src={`/brand/logo-${tone}.svg`}
      alt="Wansi"
      width={width}
      height={height}
      priority={priority}
      unoptimized
      className={className}
      style={{ height, width: "auto" }}
    />
  );
}
