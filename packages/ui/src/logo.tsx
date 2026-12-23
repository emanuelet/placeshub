import type { SVGProps } from 'react'

/** A "P" whose bowl is a contour ring around a you-are-here dot. Inherits text colour. */
export function LogoMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="12 6 44 52" width="27" height="32" aria-hidden="true" {...props}>
      <path
        d="M19.5 26.5a14 14 0 1 1 14 14a14 14 0 0 1-14-14V51"
        fill="none"
        stroke="currentColor"
        strokeWidth="8.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="33.5" cy="26.5" r="5.5" fill="#fb923c" />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={['inline-flex items-center gap-2 font-display font-bold', className]
        .filter(Boolean)
        .join(' ')}
    >
      <LogoMark />
      <span>PlacesHub</span>
    </span>
  )
}
