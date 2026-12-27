/** A grey stand-in while something loads. Give it a size with `className`. */
export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden className={`rounded-full bg-white/[0.07] motion-safe:animate-pulse ${className}`} />
}
