// Eigene Linien-Icons (1,5 px, currentColor), keine externe Icon-Bibliothek.
type P = { size?: number; className?: string };
const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  "aria-hidden": true,
});

export const Arrow = ({ size = 18, className }: P) => (
  <svg {...base(size)} strokeWidth={2} className={className}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);
export const Plus = ({ size = 18, className }: P) => (
  <svg {...base(size)} strokeWidth={2} className={className}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
export const Close = ({ size = 20, className }: P) => (
  <svg {...base(size)} strokeWidth={1.5} className={className}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);
export const Search = ({ size = 22, className }: P) => (
  <svg {...base(size)} strokeWidth={1.5} className={className}>
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </svg>
);
export const Menu = ({ size = 24, className }: P) => (
  <svg {...base(size)} strokeWidth={1.5} className={className}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
);
export const Chat = ({ size = 22, className }: P) => (
  <svg {...base(size)} strokeWidth={1.5} className={className}>
    <path d="M4 5h16v11H9l-5 4V5z" />
    <path d="M8 9h8M8 12h5" />
  </svg>
);
export const Hand = () => (
  <i className="hand">
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="text-paper"
    >
      <path d="M22 14a8 8 0 0 1-8 8" />
      <path d="M18 11v-1a2 2 0 0 0-4 0" />
      <path d="M14 10V9a2 2 0 0 0-4 0v1" />
      <path d="M10 9.5V4a2 2 0 0 0-4 0v10" />
      <path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
    </svg>
  </i>
);
