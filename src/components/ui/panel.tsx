import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export function Panel({
  title,
  subtitle,
  icon: Icon,
  children,
  className = "",
  tone = "neutral",
  id,
}: {
  title?: string;
  subtitle?: string;
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
  tone?: "neutral" | "ink" | "aqua" | "violet" | "blue" | "pink" | "lime" | "orange";
  id?: string;
}) {
  return (
    <section className={`panel ${className}`} data-tone={tone} id={id}>
      {title && (
        <header className="panel-heading">
          {Icon && (
            <span className="panel-icon">
              <Icon size={20} aria-hidden="true" />
            </span>
          )}
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
        </header>
      )}
      {children}
    </section>
  );
}
