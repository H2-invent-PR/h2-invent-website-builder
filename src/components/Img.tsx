import manifest from "@/generated/images.json";

type Entry = { sizes: { src: string; width: number; height: number }[]; width?: number; height?: number };
const M = manifest as Record<string, Entry>;

/** Responsives Bild aus assets/ (WebP in mehreren Breiten, feste Maße gegen Layout-Sprünge). */
export function Img({
  name,
  alt,
  sizes = "100vw",
  priority = false,
  className,
  style,
}: {
  name: string;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  const e = M[name];
  if (!e) throw new Error(`Bild fehlt im Manifest: ${name}`);
  const largest = e.sizes[e.sizes.length - 1]!;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={largest.src}
      srcSet={e.sizes.map((s) => `${s.src} ${s.width}w`).join(", ")}
      sizes={sizes}
      width={largest.width}
      height={largest.height}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding={priority ? "sync" : "async"}
      fetchPriority={priority ? "high" : "auto"}
      className={className}
      style={style}
    />
  );
}

export function Logo({
  name,
  alt,
  height,
  className,
}: {
  name: string;
  alt: string;
  height: number;
  className?: string;
}) {
  const e = M[`logo:${name}`];
  if (!e) throw new Error(`Logo fehlt: ${name}`);
  const s = e.sizes[0]!;
  const width = Math.round((s.width / s.height) * height);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={s.src} alt={alt} width={width} height={height} className={className} loading="lazy" decoding="async" />
  );
}
