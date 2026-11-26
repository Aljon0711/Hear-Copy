import {
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  useEffect,
  useId,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, ChevronLeft, ChevronRight, LoaderCircle, X } from "lucide-react";

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "quiet" | "danger";
  size?: "sm" | "md";
}) {
  return <button className={`button button-${variant} button-${size} ${className}`} {...props} />;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`card ${className}`}>{children}</section>;
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "blue" | "green" | "amber" | "neutral";
}) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  return (
    <span className={`avatar avatar-${size}`} aria-label={name}>
      {initials}
    </span>
  );
}

export function Input({
  label,
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  const id = useId();
  return (
    <label className="field" htmlFor={props.id ?? id}>
      <span className="field-label">{label}</span>
      <input id={props.id ?? id} className={`input ${className}`} {...props} />
    </label>
  );
}

export function Select({
  label,
  options,
  className = "",
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  options: string[];
}) {
  const id = useId();
  return (
    <label className="field" htmlFor={props.id ?? id}>
      <span className="field-label">{label}</span>
      <select id={props.id ?? id} className={`input ${className}`} {...props}>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}

export function SearchableSelect({
  label,
  options,
  placeholder = "Search options",
  value,
  onChange,
}: {
  label: string;
  options: string[];
  placeholder?: string;
  value?: string;
  onChange?: (value: string) => void;
}) {
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [hasTyped, setHasTyped] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const filteredOptions = hasTyped
    ? options.filter((option) => option.toLowerCase().includes((value ?? "").trim().toLowerCase()))
    : options;

  const selectOption = (option: string) => {
    onChange?.(option);
    setIsOpen(false);
    setHasTyped(false);
    setActiveIndex(0);
  };

  return (
    <div className={`field searchable-select ${isOpen ? "searchable-select-open" : ""}`}>
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <div className="searchable-select-input-wrap">
        <input
          id={id}
          className="input"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={`${id}-options`}
          aria-activedescendant={
            isOpen && filteredOptions[activeIndex] ? `${id}-option-${activeIndex}` : undefined
          }
          aria-haspopup="listbox"
          placeholder={placeholder}
          value={value ?? ""}
          onFocus={() => {
            setHasTyped(false);
            setActiveIndex(0);
            setIsOpen(true);
          }}
          onBlur={() => setIsOpen(false)}
          onChange={(event) => {
            onChange?.(event.target.value);
            setHasTyped(true);
            setActiveIndex(0);
            setIsOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setIsOpen(false);
              return;
            }
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              if (!isOpen) setIsOpen(true);
              if (filteredOptions.length) {
                setActiveIndex((current) =>
                  event.key === "ArrowDown"
                    ? (current + 1) % filteredOptions.length
                    : (current + filteredOptions.length - 1) % filteredOptions.length,
                );
              }
              return;
            }
            if (event.key === "Enter" && isOpen && filteredOptions[activeIndex]) {
              event.preventDefault();
              selectOption(filteredOptions[activeIndex]);
            }
          }}
        />
        <ChevronDown className="searchable-select-chevron" size={16} aria-hidden="true" />
      </div>
      {isOpen && (
        <div
          className="searchable-select-menu"
          id={`${id}-options`}
          role="listbox"
          aria-label={label}
        >
          {filteredOptions.length ? (
            filteredOptions.map((option, index) => (
              <div
                role="option"
                id={`${id}-option-${index}`}
                aria-selected={value === option}
                className={`searchable-select-option ${activeIndex === index ? "searchable-select-option-active" : ""}`}
                key={option}
                onPointerDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => selectOption(option)}
              >
                <span>{option}</span>
                {value === option && <Check size={15} aria-hidden="true" />}
              </div>
            ))
          ) : (
            <div className="searchable-select-empty" role="status">
              No matches found
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function Tabs({
  items,
  active,
  onChange,
}: {
  items: string[];
  active: string;
  onChange: (item: string) => void;
}) {
  return (
    <div className="tabs" role="tablist" aria-label="Case filters">
      {items.map((item) => (
        <button
          key={item}
          type="button"
          role="tab"
          aria-selected={active === item}
          className={`tab ${active === item ? "tab-active" : ""}`}
          onClick={() => onChange(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}

export function Modal({
  title,
  children,
  onClose,
  className = "",
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  className?: string;
}) {
  const titleId = useId();
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return createPortal(
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className={`modal ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id={titleId}>{title}</h2>
          <Button
            variant="quiet"
            size="sm"
            className="icon-button"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X size={18} />
          </Button>
        </div>
        {children}
      </section>
    </div>,
    document.body,
  );
}

export function DataTable({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className="table-scroll">
      <table className="data-table">
        <caption className="sr-only">{label}</caption>
        {children}
      </table>
    </div>
  );
}

export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="stepper" aria-label="Case progress">
      {steps.map((step, index) => {
        const complete = index < current;
        const active = index === current;
        return (
          <li
            key={step}
            className={`step ${complete ? "step-complete" : ""} ${active ? "step-current" : ""}`}
            aria-current={active ? "step" : undefined}
          >
            <span className="step-marker">{complete ? <Check size={13} /> : index + 1}</span>
            <span>{step}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Check size={19} />
      </span>
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}

export function Loader({ label = "Loading" }: { label?: string }) {
  return (
    <span className="loader" role="status">
      <LoaderCircle size={16} className="spin" />
      {label}
    </span>
  );
}

export function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  return (
    <nav className="pagination" aria-label="Table pages">
      <span>
        Page {page} of {totalPages}
      </span>
      <div className="pagination-actions">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
        >
          <ChevronLeft size={16} />
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Next page"
        >
          <ChevronRight size={16} />
        </Button>
      </div>
    </nav>
  );
}

export function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  useEffect(() => {
    const timeout = window.setTimeout(onClose, 3600);
    return () => window.clearTimeout(timeout);
  }, [message, onClose]);
  return (
    <div className="toast" role="status">
      <span className="toast-check">
        <Check size={14} />
      </span>
      {message}
      <button
        className="toast-close"
        type="button"
        aria-label="Dismiss notification"
        onClick={onClose}
      >
        <X size={15} />
      </button>
    </div>
  );
}
