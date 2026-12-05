import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement> & { size?: number }

function Svg({ size, children, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  )
}

/** "Add card" / "New Board" — 16px */
export const PlusIcon = ({ size = 16, ...p }: IconProps) => (
  <Svg size={size} {...p}><path d="M12 5v14M5 12h14" /></Svg>
)

/** Empty-state drop zone — 24px */
export const UploadIcon = ({ size = 24, ...p }: IconProps) => (
  <Svg size={size} {...p}><path d="M12 16V4M7 9l5-5 5 5M4 20h16" /></Svg>
)

/** Modal close — 12px */
export const CloseIcon = ({ size = 12, ...p }: IconProps) => (
  <Svg size={size} {...p}><path d="M18 6 6 18M6 6l12 12" /></Svg>
)

export const ChevronDownIcon = ({ size = 16, ...p }: IconProps) => (
  <Svg size={size} {...p}><path d="m6 9 6 6 6-6" /></Svg>
)

/** Brand mark — always white on the primary badge, 20px */
export const LogoIcon = ({ size = 20, ...p }: IconProps) => (
  <Svg size={size} {...p}><rect x="3" y="4" width="5" height="16" rx="1.5" /><rect x="10" y="4" width="5" height="10" rx="1.5" /><rect x="17" y="4" width="4" height="6" rx="1.5" /></Svg>
)
