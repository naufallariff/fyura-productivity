"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
} from "react";
import { Check, ChevronDown } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}
interface SelectProps {
  maxVisibleOptions?: number;
  id: string;
  options: readonly SelectOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  name?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}
const subscribeCapability = () => () => {};

function positionMenu(
  trigger: HTMLButtonElement,
  menu: HTMLDivElement,
  maxVisibleOptions?: number,
) {
  const bounds = trigger.getBoundingClientRect();
  if (bounds.bottom < 0 || bounds.top > window.innerHeight) return false;
  const availableBelow = window.innerHeight - bounds.bottom - 12;
  const availableAbove = bounds.top - 12;
  const above = availableBelow < 180 && availableAbove > availableBelow;
  const height = Math.max(
    48,
    Math.min(
      maxVisibleOptions ? maxVisibleOptions * 44 + 12 : 288,
      above ? availableAbove : availableBelow,
    ),
  );
  const width = Math.min(bounds.width, window.innerWidth - 24);
  Object.assign(menu.style, {
    width: `${width}px`,
    maxHeight: `${height}px`,
    left: `${Math.max(12, Math.min(bounds.left, window.innerWidth - width - 12))}px`,
    top: above ? "auto" : `${bounds.bottom + 6}px`,
    bottom: above ? `${window.innerHeight - bounds.top + 6}px` : "auto",
  });
  return true;
}

/** One shared select: native fallback, keyboard listbox, and a top-layer popup. */
export function Select({
  id,
  options,
  value,
  defaultValue,
  onValueChange,
  name,
  disabled,
  required,
  className = "",
  maxVisibleOptions,
  ...accessibility
}: SelectProps) {
  const enhanced = useSyncExternalStore(
    subscribeCapability,
    () => typeof HTMLElement.prototype.showPopover === "function",
    () => false,
  );
  const [localValue, setLocalValue] = useState(defaultValue ?? options[0]?.value ?? "");
  const selected = value ?? localValue;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const search = useRef({ text: "", time: 0 });
  const listId = useId();
  const selectedIndex = options.findIndex((option) => option.value === selected);

  function close() {
    menu.current?.hidePopover();
    setOpen(false);
  }
  function show(index = Math.max(0, selectedIndex)) {
    if (disabled || !menu.current || !trigger.current) return;
    positionMenu(trigger.current, menu.current, maxVisibleOptions);
    setActive(
      options[index]?.disabled
        ? Math.max(
            0,
            options.findIndex((o) => !o.disabled),
          )
        : index,
    );
    menu.current.showPopover();
    setOpen(true);
  }
  function choose(index: number) {
    const option = options[index];
    if (!option || option.disabled) return;
    setLocalValue(option.value);
    onValueChange?.(option.value);
    close();
    trigger.current?.focus();
  }
  function step(direction: number) {
    let index = active;
    for (let count = 0; count < options.length; count++) {
      index = (index + direction + options.length) % options.length;
      const option = options[index];
      if (option && !option.disabled) {
        setActive(index);
        return;
      }
    }
  }
  function keyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "Tab" || event.key === "Escape") {
      if (open) {
        close();
        if (event.key === "Escape") event.preventDefault();
      }
      return;
    }
    if (["ArrowDown", "ArrowUp", "Home", "End", "Enter", " "].includes(event.key)) {
      event.preventDefault();
      if (event.key === "Enter" || event.key === " ") {
        if (open) choose(active);
        else show();
      } else if (event.key === "Home" || event.key === "End") {
        const index =
          event.key === "Home"
            ? options.findIndex((o) => !o.disabled)
            : options.findLastIndex((o) => !o.disabled);
        if (open) setActive(Math.max(0, index));
        else show(Math.max(0, index));
      } else if (open) step(event.key === "ArrowDown" ? 1 : -1);
      else show();
      return;
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const now = Date.now();
      search.current.text =
        now - search.current.time > 600 ? event.key : search.current.text + event.key;
      search.current.time = now;
      const index = options.findIndex(
        (option) =>
          !option.disabled &&
          option.label.toLocaleLowerCase().startsWith(search.current.text.toLocaleLowerCase()),
      );
      if (index >= 0) {
        event.preventDefault();
        if (open) setActive(index);
        else show(index);
      }
    }
  }
  useEffect(() => {
    if (!open || !menu.current) return;
    const list = menu.current;
    const option = list.querySelector<HTMLElement>(`[data-index="${active}"]`);
    if (!option) return;
    if (option.offsetTop < list.scrollTop) list.scrollTop = option.offsetTop;
    else if (option.offsetTop + option.offsetHeight > list.scrollTop + list.clientHeight)
      list.scrollTop = option.offsetTop + option.offsetHeight - list.clientHeight;
  }, [active, open]);
  useEffect(() => {
    if (!open) return;
    const reposition = (event: Event) => {
      if (event.target instanceof Node && menu.current?.contains(event.target)) return;
      if (!menu.current || !trigger.current) return;
      if (!positionMenu(trigger.current, menu.current, maxVisibleOptions))
        menu.current.hidePopover();
    };
    window.addEventListener("resize", reposition);
    document.addEventListener("scroll", reposition, true);
    return () => {
      window.removeEventListener("resize", reposition);
      document.removeEventListener("scroll", reposition, true);
    };
  }, [open, maxVisibleOptions]);

  if (!enhanced)
    return (
      <span className="select-wrap">
        <select
          id={id}
          name={name}
          value={selected}
          disabled={disabled}
          required={required}
          className={`field-input ${className}`}
          {...accessibility}
          onChange={(event) => {
            setLocalValue(event.target.value);
            onValueChange?.(event.target.value);
          }}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown size={16} aria-hidden="true" />
      </span>
    );
  return (
    <span className="select-wrap">
      {name && <input type="hidden" name={name} value={selected} disabled={disabled} />}
      <button
        ref={trigger}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-required={required}
        aria-activedescendant={open && options[active] ? `${listId}-${active}` : undefined}
        disabled={disabled}
        className={`field-input select-trigger ${className}`}
        {...accessibility}
        onClick={() => (open ? close() : show())}
        onKeyDown={keyDown}
      >
        <span>{options[selectedIndex]?.label ?? "Select an option"}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      <div
        ref={menu}
        id={listId}
        popover="auto"
        role="listbox"
        aria-labelledby={id}
        className={["select-menu", maxVisibleOptions === 10 ? "select-menu--ten" : ""].join(" ")}
        onToggle={() => setOpen(menu.current?.matches(":popover-open") ?? false)}
      >
        {options.map((option, index) => (
          <div
            key={option.value}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={selected === option.value}
            aria-disabled={option.disabled || undefined}
            data-active={active === index}
            data-index={index}
            className="select-option"
            onPointerMove={() => {
              if (!option.disabled) setActive(index);
            }}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => choose(index)}
          >
            <span>{option.label}</span>
            {selected === option.value && <Check size={16} aria-hidden="true" />}
          </div>
        ))}
      </div>
    </span>
  );
}
