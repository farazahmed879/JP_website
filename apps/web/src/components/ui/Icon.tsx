/**
 * The 4 Font Awesome 5 solid icons the site uses, as inline SVG (no 70 KB icon font).
 * Renders `<i class="fas fa-NAME">` so the theme's existing CSS for those classes still applies.
 * Paths: Font Awesome Free 5 (CC BY 4.0).
 */
const ICONS = {
  "chevron-down": [
    448,
    "M207.029 381.476L12.686 187.132c-9.373-9.373-9.373-24.569 0-33.941l22.667-22.667c9.357-9.357 24.522-9.375 33.901-.04L224 284.505l154.745-154.021c9.379-9.335 24.544-9.317 33.901.04l22.667 22.667c9.373 9.373 9.373 24.569 0 33.941L240.971 381.476c-9.373 9.372-24.569 9.372-33.942 0z",
  ],
  "chevron-right": [
    320,
    "M285.476 272.971L91.132 467.314c-9.373 9.373-24.569 9.373-33.941 0l-22.667-22.667c-9.357-9.357-9.375-24.522-.04-33.901L188.505 256 34.484 101.255c-9.335-9.379-9.317-24.544.04-33.901l22.667-22.667c9.373-9.373 24.569-9.373 33.941 0L285.475 239.03c9.373 9.372 9.373 24.568.001 33.941z",
  ],
  "arrow-right": [
    448,
    "M190.5 66.9l22.2-22.2c9.4-9.4 24.6-9.4 33.9 0L441 239c9.4 9.4 9.4 24.6 0 33.9L246.6 467.3c-9.4 9.4-24.6 9.4-33.9 0l-22.2-22.2c-9.5-9.5-9.3-25 .4-34.3L311.4 296H24c-13.3 0-24-10.7-24-24v-32c0-13.3 10.7-24 24-24h287.4L190.9 101.2c-9.8-9.3-10-24.8-.4-34.3z",
  ],
  check: [
    512,
    "M173.898 439.404l-166.4-166.4c-9.997-9.997-9.997-26.206 0-36.204l36.203-36.204c9.997-9.998 26.207-9.998 36.204 0L192 312.69 432.095 72.596c9.997-9.997 26.207-9.997 36.204 0l36.203 36.204c9.997 9.997 9.997 26.206 0 36.204l-294.4 294.401c-9.998 9.997-26.207 9.997-36.204-.001z",
  ],
} as const satisfies Record<string, readonly [number, string]>;

export type IconName = keyof typeof ICONS;

type IconProps = {
  name: IconName;
  className?: string;
  /** Click target used by the mobile menu (the theme attached handlers to these <i> tags). */
  onClick?: React.MouseEventHandler<HTMLElement>;
};

export function Icon({ name, className, onClick }: IconProps) {
  const [width, path] = ICONS[name];
  return (
    <i
      className={`fas fa-${name}${className ? ` ${className}` : ""}`}
      aria-hidden="true"
      onClick={onClick}
    >
      <svg className="fa-svg" viewBox={`0 0 ${width} 512`} style={{ width: `${width / 512}em` }}>
        <path d={path} />
      </svg>
    </i>
  );
}
