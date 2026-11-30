import type { GeolocationStatus } from '../../hooks/useGeolocation';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';
import { Alert, AlertDescription } from '../ui/alert';
import { LocateFixed, MapPin, Search } from 'lucide-react';

const LOCATION_MESSAGES: Partial<Record<GeolocationStatus, string>> = {
  locating: 'Finding your location...',
  success: 'Beaches are sorted by distance from you. Your location is not saved.',
  denied: 'Location permission was denied. You can still search or pick a beach from the list or map.',
  timeout: 'Finding your location took too long. You can try again or search instead.',
  unavailable: 'Your location could not be determined. You can still search or pick a beach.',
  unsupported: 'This browser does not support location. You can still search or pick a beach.',
};

export interface BeachSearchProps {
  query: string;
  onQueryChange: (query: string) => void;
  municipality: string;
  municipalities: string[];
  onMunicipalityChange: (municipality: string) => void;
  resultCount: number;
  totalCount: number;
  locationStatus?: GeolocationStatus;
  onRequestLocation?: () => void;
  onClearLocation?: () => void;
}

export function BeachSearch({
  query,
  onQueryChange,
  municipality,
  municipalities,
  onMunicipalityChange,
  resultCount,
  totalCount,
  locationStatus = 'idle',
  onRequestLocation,
  onClearLocation,
}: BeachSearchProps) {
  const filtered = query.trim() !== '' || municipality !== '';
  const locationMessage = LOCATION_MESSAGES[locationStatus];

  return (
    <section aria-label="Find a beach" className="beach-search">
      <div className="search-query">
        <label htmlFor="beach-query" className="sr-only">Search beaches</label>
        <Search aria-hidden="true" size={18} strokeWidth={1.7} />
        <Input
          id="beach-query"
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search beaches or towns"
          className="search-query-input"
        />
      </div>
      <div className="search-filters">
        <div className="municipality-filter">
          <label htmlFor="municipality-filter" className="sr-only">Municipality</label>
          <Select value={municipality || 'all'} onValueChange={value => onMunicipalityChange(value === 'all' ? '' : value)}>
            <SelectTrigger id="municipality-filter" data-value={municipality} className="municipality-trigger">
              <MapPin aria-hidden="true" size={15} strokeWidth={1.7} />
              <SelectValue>{municipality || 'Municipality'}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
              <SelectItem value="all" data-value="">All municipalities</SelectItem>
              {municipalities.map((name) => (
                <SelectItem key={name} value={name} data-value={name}>
                  {name}
                </SelectItem>
              ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
        {onRequestLocation ? <TooltipProvider delayDuration={250}><Tooltip><TooltipTrigger asChild>{
          locationStatus === 'success' && onClearLocation ? (
            <Button type="button" onClick={onClearLocation} variant="ghost" size="sm" className="nearby-button">
              <LocateFixed aria-hidden="true" />
              <span className="sr-only">Stop using my location</span>
            </Button>
          ) : (
            <Button
              type="button"
              onClick={onRequestLocation}
              disabled={locationStatus === 'locating'}
              aria-label="Sort by nearest to me"
              variant="ghost"
              size="sm"
              className="nearby-button"
            >
              <LocateFixed aria-hidden="true" />
            </Button>
          )
        }</TooltipTrigger><TooltipContent>{locationStatus === 'success' ? 'Stop using my location' : 'Sort by nearest to me'}</TooltipContent></Tooltip></TooltipProvider> : null}
      </div>
      <div className="search-meta">
        <p aria-live="polite" className="result-count">
          {filtered ? `${resultCount} of ${totalCount} beaches` : `${totalCount} beaches`}
        </p>
        {filtered ? (
          <Button
            type="button"
            onClick={() => {
              onQueryChange('');
              onMunicipalityChange('');
            }}
            variant="link"
            size="sm"
            className="clear-filters"
          >
            Clear filters
          </Button>
        ) : null}
      </div>

      {locationMessage ? (
        <Alert role="status" variant={locationStatus === 'success' || locationStatus === 'locating' ? 'plain' : 'warning'}><AlertDescription>
          {locationMessage}
        </AlertDescription></Alert>
      ) : null}
    </section>
  );
}
