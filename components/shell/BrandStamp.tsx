/**
 * Generic shell: the DTO circle-monogram signature stamped on every portfolio
 * tool. Reusable as-is across all eight — nothing tool-specific here.
 *
 * The mark is a traced vector rendered inline so it inherits `currentColor`.
 * That covers every brand variant from one source: white on dark surfaces,
 * navy on light, black in print — set the colour on the parent, or pass a
 * variant for the fixed brand colours.
 *
 * The DTO monogram is a reserved brand asset, not covered by the project
 * licence. It is present only so the app renders. If you fork this, swap it
 * for your own mark. See LICENSE.
 */
import {
  DTO_MARK_PATH,
  DTO_MARK_TRANSFORM,
  DTO_MARK_VIEWBOX,
} from '@/lib/shell/brand-mark'

export const BRAND_NAVY = '#12233F'

type BrandVariant = 'current' | 'white' | 'navy' | 'black'

type BrandStampProps = {
  /** Rendered width/height in px. */
  size?: number
  /** `current` (default) inherits the surrounding text colour. */
  variant?: BrandVariant
  /** Accessible label; null when paired with a visible wordmark. */
  label?: string | null
  className?: string
}

const VARIANT_FILL: Record<BrandVariant, string> = {
  current: 'currentColor',
  white: '#FFFFFF',
  navy: BRAND_NAVY,
  black: '#000000',
}

export function BrandStamp({
  size = 24,
  variant = 'current',
  label = 'DTO',
  className = '',
}: BrandStampProps) {
  return (
    <svg
      viewBox={DTO_MARK_VIEWBOX}
      width={size}
      height={size}
      className={className}
      role={label ? 'img' : 'presentation'}
      aria-label={label ?? undefined}
      aria-hidden={label ? undefined : true}
    >
      <g transform={DTO_MARK_TRANSFORM}>
        <path
          d={DTO_MARK_PATH}
          fill={VARIANT_FILL[variant]}
          fillRule="evenodd"
        />
      </g>
    </svg>
  )
}

/**
 * Signature lockup: the stamp plus attribution. Sits in the tool footer so
 * every portfolio product carries the same mark.
 */
export function BrandSignature({
  className = '',
  variant = 'current',
}: {
  className?: string
  variant?: BrandVariant
}) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <BrandStamp size={26} variant={variant} label={null} />
      <span className="font-mono text-[11px] uppercase tracking-[0.18em]">
        Built by DTO
      </span>
    </span>
  )
}
