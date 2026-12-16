import type { FurnitureKind } from '../types'

/**
 * Simple line icons for catalog thumbnails, one per furniture kind. These are
 * plain drawn SVGs (no emoji, no external assets) so the catalog reads like a
 * building tool palette rather than a chat interface.
 */
interface Props {
  kind: FurnitureKind | 'window'
  size?: number
}

export function FurnitureIcon({ kind, size = 28 }: Props) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.4,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  }

  switch (kind) {
    case 'bed':
      return (
        <svg {...common}>
          <path d="M3 10v8M21 14v4M3 14h18M3 18h18" />
          <path d="M3 14v-3a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3" />
          <rect x="6" y="9.5" width="5" height="3" rx="0.6" />
          <rect x="13" y="9.5" width="5" height="3" rx="0.6" />
        </svg>
      )
    case 'wardrobe':
      return (
        <svg {...common}>
          <rect x="5" y="3" width="14" height="18" rx="1" />
          <path d="M12 3v18M10 11h.01M14 11h.01" />
        </svg>
      )
    case 'bookshelf':
      return (
        <svg {...common}>
          <rect x="5" y="3" width="14" height="18" rx="1" />
          <path d="M5 9h14M5 15h14" />
          <path d="M8 4.5v3M10 4.5v3M15.5 10.5v3M13.5 11v2.5" />
        </svg>
      )
    case 'desk':
      return (
        <svg {...common}>
          <path d="M3 9h18M5 9v10M19 9v10" />
          <path d="M3 9l2-3h14l2 3" />
        </svg>
      )
    case 'chair':
      return (
        <svg {...common}>
          <path d="M7 4v8M7 12h8M15 8v4M9 15v4M13 15v4" />
          <path d="M7 12h8l-1 3H8z" />
        </svg>
      )
    case 'studioMonitor':
      return (
        <svg {...common}>
          <rect x="7" y="3" width="10" height="18" rx="1" />
          <circle cx="12" cy="14" r="3" />
          <circle cx="12" cy="7" r="1.3" />
        </svg>
      )
    case 'subwoofer':
      return (
        <svg {...common}>
          <rect x="4" y="5" width="16" height="14" rx="1" />
          <circle cx="12" cy="12" r="4.5" />
          <circle cx="12" cy="12" r="1.3" />
        </svg>
      )
    case 'acousticPanel':
      return (
        <svg {...common}>
          <rect x="7" y="3" width="10" height="18" rx="0.8" />
          <path d="M9 6l6 3M9 10l6 3M9 14l6 3" />
        </svg>
      )
    case 'bassTrap':
      return (
        <svg {...common}>
          <path d="M5 21V5l9 16z" />
          <path d="M7 17l3-4M8 20l4-5" />
        </svg>
      )
    case 'rug':
      return (
        <svg {...common}>
          <rect x="3" y="7" width="18" height="10" rx="1" />
          <rect x="6" y="10" width="12" height="4" rx="0.5" />
        </svg>
      )
    case 'plant':
      return (
        <svg {...common}>
          <path d="M9 21h6l-1-6h-4z" />
          <path d="M12 15c0-3-2-5-5-5 0 3 2 5 5 5zM12 15c0-4 2-7 5-7 0 4-2 7-5 7z" />
        </svg>
      )
    case 'window':
      return (
        <svg {...common}>
          <rect x="5" y="4" width="14" height="16" rx="0.5" />
          <path d="M12 4v16M5 12h14" />
        </svg>
      )
    case 'nightstand':
      return (
        <svg {...common}>
          <rect x="6" y="6" width="12" height="13" rx="0.8" />
          <path d="M6 12h12M12 9h.01M12 15.5h.01M8 19v2M16 19v2" />
        </svg>
      )
    case 'floorLamp':
      return (
        <svg {...common}>
          <path d="M8 4h8l2 6H6zM12 10v10M8 20h8" />
        </svg>
      )
    case 'coffeeTable':
      return (
        <svg {...common}>
          <path d="M3 11h18M5 11v7M19 11v7M7 8h10l2 3H5z" />
        </svg>
      )
    case 'sideTable':
      return (
        <svg {...common}>
          <ellipse cx="12" cy="9" rx="7" ry="2.5" />
          <path d="M12 11.5V20M8 20h8" />
        </svg>
      )
    default:
      return (
        <svg {...common}>
          <rect x="5" y="5" width="14" height="14" rx="1" />
        </svg>
      )
  }
}
