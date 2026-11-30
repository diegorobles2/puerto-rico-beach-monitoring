import { useEffect, useState } from 'react';
import { Check, ChevronDown, MapPin } from 'lucide-react';
import type { BeachResult } from '../../utils/beachFilters';
import { normalizeText } from '../../utils/beachFilters';
import { formatDistance } from '../../utils/distance';
import { Button } from '../ui/button';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '../ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';

export function BeachPicker({ results, value, onSelect }: {
  results: BeachResult[]; value: string; onSelect: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const root = document.getElementById('root');
    if (!root) return;
    const wasInert = root.inert;
    root.inert = true;
    return () => { root.inert = wasInert; };
  }, [open]);
  const options = results.map(({ beach, distanceKm }) => ({
    value: String(beach.id),
    name: beach.name,
    municipality: beach.municipality,
    label: `${beach.name}${beach.municipality ? ` (${beach.municipality})` : ''}${distanceKm == null ? '' : ` · ${formatDistance(distanceKm)}`}`,
  }));
  const selected = options.find(option => option.value === value);
  return <Popover open={open} onOpenChange={setOpen} modal>
    <PopoverTrigger asChild>
      <Button id="beach-selector" variant="ghost" role="combobox" aria-label="Select beach"
        aria-expanded={open} aria-haspopup="listbox" data-value={value} data-searchable="true"
        className="beach-picker-trigger select-trigger" onKeyDown={event => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); setOpen(true); }
        }}>
        <MapPin aria-hidden="true" data-icon="inline-start" />
        <span className="beach-picker-label">
          <span className="beach-picker-name">{selected?.name ?? 'Select beach'}</span>
          {selected?.municipality && <span className="beach-picker-town">{selected.municipality}</span>}
        </span>
        <ChevronDown aria-hidden="true" data-icon="inline-end" />
      </Button>
    </PopoverTrigger>
    <PopoverContent align="start" aria-label="Choose a beach" className="beach-picker-popover">
      <Command label="Search beaches in list" defaultValue={value} filter={(id, search) => {
        const label = normalizeText(options.find(option => option.value === id)?.label ?? '');
        return normalizeText(search).split(/\s+/).every(term => label.includes(term)) ? 1 : 0;
      }}>
        <CommandInput aria-label="Search beaches in list" placeholder="Search beaches or towns…" />
        <CommandList label="Beach results">
          <CommandEmpty>No matching beaches.</CommandEmpty>
          <CommandGroup>
            {options.map(option => <CommandItem key={option.value} value={option.value} data-value={option.value}
              onSelect={() => { onSelect(option.value); setOpen(false); }}>
              <span className="beach-picker-label flex-1">
                <span className="beach-picker-name">{option.name}</span>{' '}
                <span className="beach-picker-town">{option.label.slice(option.name.length).trim()}</span>
              </span>
              {option.value === value && <Check aria-hidden="true" />}
            </CommandItem>)}
          </CommandGroup>
        </CommandList>
      </Command>
    </PopoverContent>
  </Popover>;
}
