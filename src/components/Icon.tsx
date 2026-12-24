// Ícones de traço desenhados para o projeto (24 x 24).
const paths = {
  home: 'M3.5 10.6 12 3.5l8.5 7.1V19a1.5 1.5 0 0 1-1.5 1.5h-4.2v-5.6H9.2v5.6H5A1.5 1.5 0 0 1 3.5 19z',
  burger:
    'M4.2 10.4C4.2 6.6 7.6 4 12 4s7.8 2.6 7.8 6.4zM3.5 13.6h17M5 16.6h14v.9a2.7 2.7 0 0 1-2.7 2.7H7.7A2.7 2.7 0 0 1 5 17.5z',
  bag: 'M5.2 8.2h13.6l-.9 11a1.5 1.5 0 0 1-1.5 1.4H7.6a1.5 1.5 0 0 1-1.5-1.4zM9 8.2V6.8a3 3 0 0 1 6 0v1.4',
  store:
    'M4 9.5 5.6 4h12.8L20 9.5M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0M5.5 11.8V20h13v-8.2M10 20v-4.6h4V20',
  search: 'M10.8 17.6a6.8 6.8 0 1 0 0-13.6 6.8 6.8 0 0 0 0 13.6zM20 20l-4.4-4.4',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  close: 'M6 6l12 12M18 6 6 18',
  check: 'M4.5 12.5 9.5 17.5 19.5 6.5',
  back: 'M15 5 8 12l7 7',
  next: 'M9 5l7 7-7 7',
  trash: 'M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.8 12.2A1.5 1.5 0 0 0 8.8 20.6h6.4a1.5 1.5 0 0 0 1.5-1.4L17.5 7M10 11v6M14 11v6',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5V12l3 2',
  pin: 'M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11zM12 12.2a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8z',
  bike: 'M5.5 18.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18.5 18.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM5.5 15.5 9 8.5h5l4.5 7M9 8.5 7.5 5.5H5M14 8.5l-2.5 7h-6',
  flame: 'M12 21c3.6 0 6-2.4 6-5.8 0-3.9-3.2-5.7-3.8-9.7-1.9 1.3-3 3.2-3 5.2-1-.6-1.6-1.6-1.8-2.9C7.6 9.4 6 11.7 6 15.2 6 18.6 8.4 21 12 21z',
  star: 'm12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z',
  rotate: 'M20 12a8 8 0 1 1-2.6-5.9M20 4.5V8h-3.5',
  layers: 'M12 3.5 21 8l-9 4.5L3 8zM3 12l9 4.5 9-4.5M3 16l9 4.5 9-4.5',
  sparkle: 'M12 3.5c.6 4.2 2.3 5.9 6.5 6.5-4.2.6-5.9 2.3-6.5 6.5-.6-4.2-2.3-5.9-6.5-6.5 4.2-.6 5.9-2.3 6.5-6.5zM19 15.5c.3 1.6.9 2.2 2.5 2.5-1.6.3-2.2.9-2.5 2.5-.3-1.6-.9-2.2-2.5-2.5 1.6-.3 2.2-.9 2.5-2.5z',
  leaf: 'M5 19c0-8 5-13.5 14.5-14.5C19 14 13.5 19 5 19zM5 19l7-7',
  chat: 'M4 20l1.2-4.1A8 8 0 1 1 8.3 19zM8.5 10.5h7M8.5 13.5h4.5',
  edit: 'M4.5 19.5h3.8L19 8.8a2.1 2.1 0 0 0-3-3L5.3 16.5zM14.5 7.3l2.9 2.9',
} as const

export type IconName = keyof typeof paths

type Props = { name: IconName; size?: number; className?: string; strokeWidth?: number }

export default function Icon({ name, size = 22, className, strokeWidth = 2 }: Props) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  )
}
