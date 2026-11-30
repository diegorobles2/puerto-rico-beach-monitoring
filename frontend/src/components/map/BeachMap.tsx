import { divIcon, type LeafletEventHandlerFnMap, type Map as LeafletMap } from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import type { Beach } from '../../types';
import type { Coordinates } from '../../utils/distance';
import { UserLocationMarker } from './UserLocationMarker';
import { useEffect, useRef, useState } from 'react';
import { Button } from '../ui/button';

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function beachLabel(beach: Beach, selected: boolean): string {
  return `${beach.name}${beach.municipality ? `, ${beach.municipality}` : ''}${selected ? ' (selected)' : ''}`;
}

// Leaflet markers with keyboard: true are focusable role="button" divs, but a
// div does not turn Enter or Space into a click, so the handler below does.
function markerIcon(beach: Beach, selected: boolean) {
  const size = selected ? 32 : 24;
  return divIcon({
    className: `beach-marker${selected ? ' beach-marker--selected' : ''}`,
    html: `<span class="sr-only">${escapeHtml(beachLabel(beach, selected))}</span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

export function BeachMap({
  beaches = [],
  selectedBeachId,
  onSelect,
  userLocation = null,
  onSkipToConditions,
  username,
  photoUrl,
}: {
  beaches?: Beach[];
  onSkipToConditions?: () => void;
  selectedBeachId?: number | string | null;
  onSelect?: (beachId: number | string) => void;
  userLocation?: Coordinates | null;
  username?: string;
  photoUrl?: string | null;
}) {
  const [mapExpanded, setMapExpanded] = useState(false);
  const mapRef = useRef<LeafletMap | null>(null);
  useEffect(() => {
    if (!mapExpanded) return;
    // Leaflet must measure its container after the phone map becomes visible.
    const frame = requestAnimationFrame(() => {
      mapRef.current?.invalidateSize();
      if (beaches.length) mapRef.current?.fitBounds(beaches.map(beach => [beach.latitude, beach.longitude]), { padding: [24, 24], maxZoom: 12 });
    });
    return () => cancelAnimationFrame(frame);
  }, [mapExpanded, beaches]);
  return (
    <section id="beach-map" aria-label="Beach map" aria-describedby="beach-map-help" className="map-panel" data-expanded={mapExpanded}>
      <Button type="button" variant="ghost" className="map-toggle" aria-expanded={mapExpanded} aria-controls="beach-map-canvas" onClick={() => setMapExpanded(value => !value)}>
        {mapExpanded ? 'Hide map' : 'Show map'} <span aria-hidden="true">{mapExpanded ? '−' : '+'}</span>
      </Button>
      <a
        href="#beach-conditions"
        onClick={onSkipToConditions ? event => { event.preventDefault(); onSkipToConditions(); } : undefined}
        className="sr-only focus:not-sr-only focus:inline-flex focus:min-h-11 focus:items-center focus:rounded focus:bg-white focus:px-3 focus:text-sky-800 focus:underline"
      >
        Skip map to beach conditions
      </a>
      <div id="beach-map-canvas" className="map-canvas">
        {/* MapContainer consumes bounds at mount; refit when the catalog first arrives. */}
        <MapContainer
          key={beaches.length ? 'catalog' : 'empty'}
          center={beaches.length ? undefined : [18.22, -66.59]}
          zoom={9}
          bounds={beaches.length ? beaches.map(beach => [beach.latitude, beach.longitude] as [number, number]) : undefined}
          boundsOptions={{ padding: [24, 24], maxZoom: 12 }}
          whenReady={function (this: LeafletMap) { mapRef.current = this; }}
          className="h-full w-full"
        >
          <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {beaches.map((beach) => {
            const selected = String(beach.id) === String(selectedBeachId);
            const handlers: LeafletEventHandlerFnMap = {
              click: () => onSelect?.(beach.id),
              keydown: (event) => {
                const key = (event.originalEvent as KeyboardEvent).key;
                if (key !== 'Enter' && key !== ' ') return;
                event.originalEvent.preventDefault();
                onSelect?.(beach.id);
                event.target.openPopup();
              },
            };
            return (
              <Marker
                key={beach.id}
                position={[beach.latitude, beach.longitude]}
                icon={markerIcon(beach, selected)}
                keyboard
                zIndexOffset={selected ? 1000 : 0}
                eventHandlers={handlers}
              >
                <Popup>
                  {beach.name}
                  {beach.municipality ? `, ${beach.municipality}` : ''}
                </Popup>
              </Marker>
            );
          })}
          {userLocation ? <UserLocationMarker position={[userLocation.latitude, userLocation.longitude]} username={username} photoUrl={photoUrl} /> : null}
        </MapContainer>
      </div>
      <p id="beach-map-help" className="map-help">
        Select a marker, or use the beach list above. Keyboard: Tab to a marker, then Enter to select.
      </p>
    </section>
  );
}
