import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;

/** Shield mark used throughout the product. */
export function Logo({ size = 24, withGlyph = true, ...rest }: { size?: number; withGlyph?: boolean } & P) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" {...rest}>
      <path d="M16 3l11 4v8c0 7-4.6 12.4-11 14.5C9.6 27.4 5 22 5 15V7l11-4z" fill="var(--accent)" />
      {withGlyph && (
        <path
          d="M16 10.6a2.7 2.7 0 00-1.1 5.16v3.14a1.1 1.1 0 002.2 0v-3.14A2.7 2.7 0 0016 10.6z"
          fill="var(--accent-ink)"
        />
      )}
    </svg>
  );
}

/** Stroke icon helper: pass one or more path `d` strings. */
export function Stroke({
  d,
  size = 20,
  sw = 1.8,
  children,
  ...rest
}: { d?: string | string[]; size?: number; sw?: number } & Omit<P, "d">) {
  const paths = d ? ([] as string[]).concat(d) : [];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} {...rest}>
      {paths.map((p, i) => (
        <path key={i} d={p} />
      ))}
      {children}
    </svg>
  );
}

export function SunIcon(props: P) {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} {...props}>
      <circle cx={12} cy={12} r={4} />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

export function MoonIcon(props: P) {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} {...props}>
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
    </svg>
  );
}
