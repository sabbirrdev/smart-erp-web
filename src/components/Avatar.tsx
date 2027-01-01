interface Props { initials: string; color?: string; size?: 'sm'|'md'|'lg' }
export default function Avatar({ initials, color='violet', size='md' }: Props) {
  return <span className={`avatar avatar-${color} avatar-${size}`}>{initials}</span>
}