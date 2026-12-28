/** The model sometimes sends an object where a sentence was asked for. */
function asText(point: unknown) {
  if (typeof point === 'string') return point
  if (!point || typeof point !== 'object') return String(point)
  return Object.values(point).filter((value) => typeof value === 'string').join(': ') || JSON.stringify(point)
}

export function PointList({ title, points }: { title: string; points?: unknown[] | null }) {
  if (!points?.length) return null
  return (
    <section>
      <h3 className="mb-2 text-[15px] font-semibold">{title}</h3>
      <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-[1.5] opacity-85 marker:text-current/50">
        {points.map((point, index) => <li key={index} className="break-words">{asText(point)}</li>)}
      </ul>
    </section>
  )
}
