import { Check, ChevronDown, X } from 'lucide-react'
import { useState } from 'react'

import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/Components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/Components/ui/popover'
import { cn } from '@/Lib/utils'

export interface SearchSelectOption {
  value: string
  label: string
}

interface SearchSelectProps {
  id?: string
  /** Tashqi yorliq elementi (FilterField) */
  labelledBy?: string
  value: string | null
  onChange: (value: string | null) => void
  options: SearchSelectOption[]
  placeholder: string
  searchPlaceholder: string
  emptyText: string
  /** Tozalash tugmasi uchun yorliq; berilmasa qiymatni bo'shatib bo'lmaydi */
  clearLabel?: string
  loading?: boolean
  className?: string
}

/**
 * Qidiruvli select — variantlar yuzlab bo'lganda (tashkilotlar). Ko'rinishi oddiy Select bilan bir xil:
 * menyu maydon ostidan, maydon kengligida ochiladi; uzun nom qatorga sig'masa "..." bilan uziladi.
 */
export default function SearchSelect({
  id,
  labelledBy,
  value,
  onChange,
  options,
  placeholder,
  searchPlaceholder,
  emptyText,
  clearLabel,
  loading,
  className,
}: SearchSelectProps) {
  const [open, setOpen] = useState(false)
  const selected = options.find((o) => o.value === value)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div className={cn('relative', className)}>
        <PopoverTrigger asChild>
          <button
            id={id}
            type="button"
            role="combobox"
            aria-labelledby={labelledBy}
            aria-expanded={open}
            className={cn(
              'flex h-9 w-full items-center gap-2 rounded-md border border-input bg-transparent px-3 text-left text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30',
              selected && clearLabel && 'pr-14',
            )}
          >
            <span className={cn('min-w-0 flex-1 truncate', !selected && 'text-muted-foreground')}>
              {selected?.label ?? placeholder}
            </span>
            <ChevronDown className="pointer-events-none absolute right-3 size-4 shrink-0 text-muted-foreground" />
          </button>
        </PopoverTrigger>
        {selected && clearLabel && (
          <button
            type="button"
            aria-label={clearLabel}
            title={clearLabel}
            onClick={() => onChange(null)}
            className="absolute top-1/2 right-8 flex size-5 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) min-w-56 p-0">
        <Command>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList>
            <CommandEmpty>{loading ? '…' : emptyText}</CommandEmpty>
            <CommandGroup>
              {options.map((o) => (
                <CommandItem
                  key={o.value}
                  // Qidiruv nom bo'yicha; value — id, bir xil nomli tashkilotlar adashmasin
                  value={o.value}
                  keywords={[o.label]}
                  onSelect={() => {
                    onChange(o.value)
                    setOpen(false)
                  }}
                  className="items-start"
                >
                  <Check className={cn('mt-0.5', o.value === value ? 'opacity-100' : 'opacity-0')} />
                  <span className="min-w-0 break-words">{o.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
