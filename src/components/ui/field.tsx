import {
  Children,
  cloneElement,
  isValidElement,
  type InputHTMLAttributes,
  type ComponentProps,
  type ReactNode,
} from "react";
import { Select } from "./select";
export { Select };

export function Input({ className = "", ...props }: ComponentProps<"input">) {
  return <input className={`field-input ${className}`} {...props} />;
}
export function Field({
  label,
  hint,
  children,
  htmlFor,
  error,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  htmlFor: string;
  error?: string;
}) {
  return (
    <div className="field">
      <label htmlFor={htmlFor}>{label}</label>
      {Children.map(children, (child) => {
        if (
          !isValidElement<{ "aria-describedby"?: string; "aria-invalid"?: boolean }>(child) ||
          (child.type !== Input && child.type !== Select)
        )
          return child;
        return cloneElement(child, {
          "aria-describedby":
            [
              child.props["aria-describedby"],
              hint && `${htmlFor}-hint`,
              error && `${htmlFor}-error`,
            ]
              .filter(Boolean)
              .join(" ") || undefined,
          "aria-invalid": error ? true : child.props["aria-invalid"],
        });
      })}
      {hint && (
        <p id={`${htmlFor}-hint`} className="field-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${htmlFor}-error`} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}
export function Switch({
  label,
  hint,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label: string; hint?: string }) {
  return (
    <label className="switch-row">
      <span>
        <span className="switch-title">{label}</span>
        {hint && <span className="field-hint">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" aria-label={label} {...props} />
      <span className="switch-track" aria-hidden="true" />
    </label>
  );
}
