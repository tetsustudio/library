// Classes for fields that open a popover (Combobox, DatePicker). They match the
// SelectTrigger of ui/select.tsx, so a select, a combobox and a date picker line up
// side by side with the same height, padding and focus ring.
export const fieldTriggerClass =
  'flex h-10 w-full items-center gap-1.5 rounded-full border border-input bg-transparent px-4 py-2 text-left text-base font-normal transition-colors outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm'
