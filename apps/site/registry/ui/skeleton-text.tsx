import { Skeleton } from '@/components/ui/skeleton'

// Paragraph placeholder: pulsing bars instead of a spinner, for content whose final shape
// is known (a table row, a paragraph). The last line is shorter, like real text.
export function SkeletonText({ lines = 3 }: { lines?: number }) {
  return (
    <div className="flex flex-col gap-2">
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={`h-3.5 ${i === lines - 1 ? 'w-2/3' : 'w-full'}`} />
      ))}
    </div>
  )
}
