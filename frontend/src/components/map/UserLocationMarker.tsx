import { useMemo } from 'react';
import { createPortal } from 'react-dom';
import { divIcon } from 'leaflet';
import { CircleMarker, Marker, Popup } from 'react-leaflet';
import { ProfileAvatar } from '../common/ProfileAvatar';

export function UserLocationMarker({ position, username, photoUrl }: {
  position: [number, number]; username?: string; photoUrl?: string | null;
}) {
  const container = useMemo(() => document.createElement('div'), []);
  const icon = useMemo(() => divIcon({
    html: container, className: 'user-location-avatar-marker', iconSize: [48, 48], iconAnchor: [24, 64],
  }), [container]);
  return <>
    <CircleMarker center={position} radius={6} pathOptions={{ color: '#7c3aed', fillOpacity: 0.8 }}><Popup>Your location</Popup></CircleMarker>
    <Marker position={position} icon={icon} interactive={false} keyboard={false} zIndexOffset={2000} />
    {createPortal(<div className="user-location-photo" aria-hidden="true"><ProfileAvatar username={username} photoUrl={photoUrl} /></div>, container)}
  </>;
}
