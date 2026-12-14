// The EventHub mark: a pinned ticket with a string of prayer flags.
// Same drawing as public/favicon.svg and the link-preview image.
const Logo = ({ size = 36, className = "" }) => (
  <svg
    className={`logo-mark ${className}`.trim()}
    width={size}
    height={size}
    viewBox="0 0 64 64"
    aria-hidden="true"
  >
    <rect x="2" y="2" width="60" height="60" rx="15" fill="#2349C8" stroke="#0E1B4D" strokeWidth="3" />
    <g transform="rotate(-8 32 35)">
      <path
        d="M16 14H48Q51 14 51 17V35.5A4.5 4.5 0 0 0 51 44.5V51Q51 54 48 54H16Q13 54 13 51V44.5A4.5 4.5 0 0 0 13 35.5V17Q13 14 16 14Z"
        fill="#FFFFFF"
        stroke="#0E1B4D"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M18 29H46" stroke="#0E1B4D" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M19 29h8l-4 9Z" fill="#E4382E" stroke="#0E1B4D" strokeWidth="2" strokeLinejoin="round" />
      <path d="M28 29h8l-4 9Z" fill="#1FA561" stroke="#0E1B4D" strokeWidth="2" strokeLinejoin="round" />
      <path d="M37 29h8l-4 9Z" fill="#F7C52B" stroke="#0E1B4D" strokeWidth="2" strokeLinejoin="round" />
      <rect x="21" y="45" width="22" height="4" rx="1.5" fill="#0E1B4D" />
      <circle cx="32" cy="14" r="6" fill="#F7C52B" stroke="#0E1B4D" strokeWidth="3" />
    </g>
  </svg>
);
export default Logo;
