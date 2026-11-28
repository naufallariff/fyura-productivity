import Link from "next/link";

export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <svg className={`brand-mark ${className}`} viewBox="0 0 48 48" aria-hidden="true">
      <use href="/icon.svg#fyura-mark" />
    </svg>
  );
}
export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="brand" aria-label="Fyura home">
      <span className="brand-symbol">
        <BrandMark />
      </span>
      {!compact && (
        <span className="brand-wordmark">
          Fyura<span>PERSONAL WORKSPACE</span>
        </span>
      )}
    </Link>
  );
}
