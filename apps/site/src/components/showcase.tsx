'use client'

import { useState, type ReactNode } from 'react'
import { CopyIcon, MailIcon, SearchIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer'
import { Meter, MeterLabel, MeterTrack, MeterIndicator, MeterValue } from '@/components/ui/meter'
import { NumberField } from '@/components/ui/number-field'
import { Progress, ProgressIndicator, ProgressLabel, ProgressTrack, ProgressValue } from '@/components/ui/progress'
import { Radio, RadioGroup } from '@/components/ui/radio-group'
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs'
import { Toggle, ToggleGroup } from '@/components/ui/toggle-group'
import { Calendar } from '@/components/ui/calendar'
import { Combobox } from '@/components/ui/combobox'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { DatePicker } from '@/components/ui/date-picker'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Label } from '@/components/ui/label'
import { LabeledSwitch } from '@/components/ui/labeled-switch'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { SkeletonText } from '@/components/ui/skeleton-text'
import { Switch } from '@/components/ui/switch'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/components/ui/toast'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { CopyCommand } from './copy-command'
import { ViewLink } from './frame-controls'

const SERVICES = [
  { value: 'storage', label: 'Storage' },
  { value: 'mail', label: 'Mail' },
  { value: 'payments', label: 'Payments' },
  { value: 'notifications', label: 'Notifications' },
  { value: 'speech', label: 'Speech' },
]

// One part: its demo on the ground of the style, and its caption on the paper of the site. The 29 stay mounted in
// every view, and the address only hides the others, so nothing typed or chosen in a demo is lost.
function Item({ name, children }: { name: string; children: ReactNode }) {
  return (
    <section id={name} className="piece">
      <div
        className="spot"
        // The links of the pagination demo point to its own address. Trying them must not change the view.
        onClickCapture={(event) => (event.target as Element).closest('a[href^="#"]') && event.preventDefault()}
      >
        {children}
      </div>
      <div className="caption site">
        <h3 data-view-title tabIndex={-1}>
          <ViewLink to={name}>{name}</ViewLink>
        </h3>
        <a href={`/r/${name}.json`}>/r/{name}.json</a>
        <CopyCommand command={`npx shadcn@latest add https://library.tetsustudio.com/r/${name}.json`} />
      </div>
    </section>
  )
}

export function Showcase() {
  const [role, setRole] = useState('editor')
  const [open, setOpen] = useState(false)
  const [notify, setNotify] = useState(true)
  const [published, setPublished] = useState(true)
  const [service, setService] = useState('')
  const [due, setDue] = useState('')

  return (
    <>
      <Item name="button">
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="destructive">Delete</Button>
      </Item>

      <Item name="dropdown-menu">
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" />}>Open menu</DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem>Profile</DropdownMenuItem>
            <DropdownMenuItem>Settings</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive">Delete account</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </Item>

      <Item name="command">
        <div className="w-full max-w-sm overflow-hidden rounded-lg border border-border">
          <Command onAction={(value) => toast(`Command: ${String(value)}`)}>
            <CommandInput aria-label="Search commands" placeholder="Search commands…" />
            <CommandList>
              <CommandGroup heading="Project">
                <CommandItem value="new">New project</CommandItem>
                <CommandItem value="import">Import</CommandItem>
              </CommandGroup>
              <CommandGroup heading="Account">
                <CommandItem value="billing">Billing</CommandItem>
              </CommandGroup>
            </CommandList>
            <CommandEmpty>No results.</CommandEmpty>
          </Command>
        </div>
      </Item>

      <Item name="label">
        <div className="flex flex-col gap-2">
          <Label htmlFor="demo-name">Name</Label>
          <Input id="demo-name" placeholder="Ada Lovelace" className="max-w-xs" />
        </div>
      </Item>

      <Item name="input">
        <Input placeholder="Email address" type="email" className="max-w-xs" />
      </Item>

      <Item name="input-group">
        <InputGroup className="max-w-xs">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput placeholder="Search" />
        </InputGroup>
        <InputGroup className="max-w-xs">
          <InputGroupAddon>
            <MailIcon />
          </InputGroupAddon>
          <InputGroupInput placeholder="you@example.com" />
        </InputGroup>
      </Item>

      <Item name="textarea">
        <Textarea placeholder="Write a note" className="max-w-sm" />
      </Item>

      <Item name="number-field">
        <NumberField
          aria-label="Glasses"
          decrementLabel="One less glass"
          incrementLabel="One more glass"
          defaultValue={3}
          min={0}
          max={20}
        />
      </Item>

      <Item name="checkbox">
        <div className="flex flex-col gap-3">
          <Label className="gap-3">
            <Checkbox defaultChecked /> Drink water
          </Label>
          <Label className="gap-3">
            <Checkbox /> Read 20 pages
          </Label>
          <Label className="gap-3">
            <Checkbox defaultChecked="indeterminate" /> Stretch (partial)
          </Label>
        </div>
      </Item>

      <Item name="switch">
        <div className="flex items-center gap-3">
          <Switch id="demo-switch" checked={notify} onCheckedChange={setNotify} />
          <Label htmlFor="demo-switch">Email me when something changes</Label>
        </div>
      </Item>

      <Item name="labeled-switch">
        <LabeledSwitch
          name="Publish the article"
          label={{ on: 'Published', off: 'Draft' }}
          checked={published}
          onChange={setPublished}
        />
      </Item>

      <Item name="radio-group">
        <RadioGroup aria-label="Habit type" defaultValue="check">
          <Label className="gap-3">
            <Radio value="check" /> Check off
          </Label>
          <Label className="gap-3">
            <Radio value="count" /> Count
          </Label>
        </RadioGroup>
      </Item>

      <Item name="toggle-group">
        <ToggleGroup aria-label="Days" defaultValue={['mon', 'wed']}>
          {['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((d) => (
            <Toggle key={d} value={d} aria-label={d} className="uppercase">
              {d[0]}
            </Toggle>
          ))}
        </ToggleGroup>
      </Item>

      <Item name="select">
        <Select value={role} onValueChange={(v) => setRole(String(v))}>
          <SelectTrigger aria-label="Role" className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="viewer">Viewer</SelectItem>
            <SelectItem value="editor">Editor</SelectItem>
            <SelectItem value="admin">Admin</SelectItem>
          </SelectContent>
        </Select>
      </Item>

      <Item name="combobox">
        <div className="w-full max-w-xs">
          <Combobox
            label="Service"
            placeholder="Find a service"
            options={SERVICES}
            value={service}
            onChange={setService}
          />
        </div>
      </Item>

      <Item name="calendar">
        <Calendar />
      </Item>

      <Item name="date-picker">
        <DatePicker placeholder="Due date" value={due} onChange={setDue} className="max-w-xs" />
      </Item>

      <Item name="dialog">
        <Button variant="secondary" onClick={() => setOpen(true)}>
          Open dialog
        </Button>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Archive project</DialogTitle>
              <DialogDescription>You can restore it from Settings for 30 days.</DialogDescription>
            </DialogHeader>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button onClick={() => setOpen(false)}>Archive</Button>
            </div>
          </DialogContent>
        </Dialog>
      </Item>

      <Item name="drawer">
        <Drawer>
          <DrawerTrigger render={<Button variant="outline" />}>Open drawer</DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>New habit</DrawerTitle>
              <DrawerDescription>A bottom sheet on mobile.</DrawerDescription>
            </DrawerHeader>
            <DrawerClose render={<Button />}>Done</DrawerClose>
          </DrawerContent>
        </Drawer>
      </Item>

      <Item name="popover">
        <Popover>
          <PopoverTrigger render={<Button variant="outline" />}>Show details</PopoverTrigger>
          <PopoverContent>
            <PopoverHeader>
              <PopoverTitle>Deploy</PopoverTitle>
              <PopoverDescription>Last deploy finished 4 minutes ago.</PopoverDescription>
            </PopoverHeader>
          </PopoverContent>
        </Popover>
      </Item>

      <Item name="tooltip">
        <Tooltip>
          <TooltipTrigger render={<Button variant="outline" size="icon" />}>
            <MailIcon />
          </TooltipTrigger>
          <TooltipContent>Send by email</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger render={<Button variant="outline" size="icon" />}>
            <CopyIcon />
          </TooltipTrigger>
          <TooltipContent>Copy the link</TooltipContent>
        </Tooltip>
      </Item>

      <Item name="tabs">
        <Tabs defaultValue="today" className="w-full max-w-sm">
          <TabsList aria-label="Range">
            <TabsTab value="today">Today</TabsTab>
            <TabsTab value="week">Week</TabsTab>
            <TabsTab value="month">Month</TabsTab>
          </TabsList>
          <TabsPanel value="today">Today's habits.</TabsPanel>
          <TabsPanel value="week">This week.</TabsPanel>
          <TabsPanel value="month">This month.</TabsPanel>
        </Tabs>
      </Item>

      <Item name="pagination">
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious href="#pagination" />
            </PaginationItem>
            <PaginationItem>
              <PaginationLink href="#pagination">1</PaginationLink>
            </PaginationItem>
            <PaginationItem>
              <PaginationLink href="#pagination" isActive>
                2
              </PaginationLink>
            </PaginationItem>
            <PaginationItem>
              <PaginationEllipsis />
            </PaginationItem>
            <PaginationItem>
              <PaginationNext href="#pagination" />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </Item>

      <Item name="table">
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
      </Item>

      <Item name="progress">
        <Progress value={60} className="max-w-sm">
          <ProgressLabel>Daily completion</ProgressLabel>
          <ProgressValue />
          <ProgressTrack>
            <ProgressIndicator />
          </ProgressTrack>
        </Progress>
      </Item>

      <Item name="meter">
        <Meter value={3} min={0} max={8} className="max-w-sm">
          <MeterLabel>Glasses of water</MeterLabel>
          <MeterValue />
          <MeterTrack>
            <MeterIndicator />
          </MeterTrack>
        </Meter>
      </Item>

      <Item name="skeleton">
        <div className="flex w-full max-w-sm items-center gap-3">
          <Skeleton className="size-10 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      </Item>

      <Item name="skeleton-text">
        <div className="w-full max-w-sm">
          <SkeletonText lines={3} />
        </div>
      </Item>

      <Item name="toast">
        <Button variant="secondary" onClick={() => toast.success?.('Saved') ?? toast('Saved')}>
          Show toast
        </Button>
        <Button variant="outline" onClick={() => toast.error?.('Could not save') ?? toast('Could not save')}>
          Show error
        </Button>
      </Item>
    </>
  )
}
