"use client";

import type { ReactNode } from "react";

const paths: Record<string, ReactNode> = {
  search: <><circle cx="11" cy="11" r="6.8" /><path d="m16 16 4 4" /></>,
  home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-7h6v7" /></>,
  folder: <><path d="M3 6.5h7l2 2h9v10H3z" /><path d="M3 9h18" /></>,
  quote: <><path d="M4 5h7v7H5v4H3v-6a5 5 0 0 1 1-5ZM15 5h7v7h-6v4h-2v-6a5 5 0 0 1 1-5Z" /></>,
  spark: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" /></>,
  board: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M8 4v16M15 4v16" /></>,
  report: <><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5M9 13h7M9 17h7" /></>,
  plus: <><path d="M12 5v14M5 12h14" /></>,
  chevron: <path d="m8 10 4 4 4-4" />,
  arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
  more: <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>,
  close: <><path d="m6 6 12 12M18 6 6 18" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  tag: <><path d="m3 12 9 9 9-9-9-9H3z" /><circle cx="8" cy="8" r="1" /></>,
  edit: <><path d="m14 5 5 5M4 20l4-.8L19.2 8a2.1 2.1 0 0 0-3-3L5 16.2 4 20Z" /></>,
  archive: <><path d="M4 7h16v13H4zM3 4h18v3H3zM10 11h4" /></>,
  download: <><path d="M12 3v12M7 10l5 5 5-5M4 20h16" /></>,
  people: <><circle cx="9" cy="8" r="3" /><path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5v1" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
};

export function Icon({
  name,
  size = 18,
  className = "",
}: {
  name: keyof typeof paths;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

export function Button({
  children,
  onClick,
  variant = "secondary",
  className = "",
  disabled = false,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "ghost" | "quiet";
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <button
      className={`button button-${variant} ${className}`}
      type={type}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        aria-label={title}
        aria-modal="true"
        className="modal-card"
        role="dialog"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-head">
          <h2>{title}</h2>
          <button aria-label="Close dialog" className="icon-button" onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

export function TagChip({
  children,
  color = "lavender",
  onClick,
}: {
  children: ReactNode;
  color?: string;
  onClick?: () => void;
}) {
  return (
    <button
      className={`tag-chip tag-${color}`}
      onClick={onClick}
      type="button"
    >
      <span className="tag-dot" />
      {children}
    </button>
  );
}
