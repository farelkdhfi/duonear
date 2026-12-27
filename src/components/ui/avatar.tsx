const tones = {
  pink: 'bg-blush text-[#8f3a62]',
  blue: 'bg-mist text-[#2f5a8f]',
}

/** A profile picture, or the first letter of the name when there is none. */
export function Avatar({ name, url, tone, className = 'size-9' }: {
  name: string
  url?: string | null
  tone: keyof typeof tones
  className?: string
}) {
  const shape = `shrink-0 rounded-full ${className}`
  // Pictures come from user storage at any size, so next/image has no use here.
  // eslint-disable-next-line @next/next/no-img-element
  if (url) return <img src={url} alt={name} draggable={false} className={`object-cover ${shape}`} />
  return (
    <span role="img" aria-label={name} className={`grid place-items-center font-semibold ${tones[tone]} ${shape}`}>
      {name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  )
}
