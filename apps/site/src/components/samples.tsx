'use client'

import { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from '@/components/ui/meter'
import { Progress, ProgressIndicator, ProgressLabel, ProgressTrack, ProgressValue } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

// The demos that are on show in two places: as parts of the library, and as the content of the shell demo.

export function TableSample() {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Service</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Latency</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>storage</TableCell>
          <TableCell>Healthy</TableCell>
          <TableCell className="text-right font-mono">42 ms</TableCell>
        </TableRow>
        <TableRow>
          <TableCell>mail</TableCell>
          <TableCell>Degraded</TableCell>
          <TableCell className="text-right font-mono">310 ms</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  )
}

export function ProgressSample({ className }: { className?: string }) {
  return (
    <Progress value={60} className={className}>
      <ProgressLabel>Daily completion</ProgressLabel>
      <ProgressValue />
      <ProgressTrack>
        <ProgressIndicator />
      </ProgressTrack>
    </Progress>
  )
}

export function MeterSample({ className }: { className?: string }) {
  return (
    <Meter value={3} min={0} max={8} className={className}>
      <MeterLabel>Glasses of water</MeterLabel>
      <MeterValue />
      <MeterTrack>
        <MeterIndicator />
      </MeterTrack>
    </Meter>
  )
}

export function SkeletonSample({ className = '' }: { className?: string }) {
  return (
    <div className={`flex w-full items-center gap-3 ${className}`}>
      <Skeleton className="size-10 rounded-full" />
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton className="h-3 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  )
}
