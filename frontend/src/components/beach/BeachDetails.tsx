import type { Beach } from '../../types';
import { formatDistance } from '../../utils/distance';

export function BeachDetails({ beach, distanceKm = null }: { beach: Beach; distanceKm?: number | null }) {
  return (
    <section aria-label="Beach details" className="beach-details">
      <dl>
        {beach.municipality ? (
          <div>
            <dt className="inline font-medium">Municipality: </dt>
            <dd className="inline">{beach.municipality}</dd>
          </div>
        ) : null}
        {distanceKm != null ? (
          <div>
            <dt className="inline font-medium">Distance from you: </dt>
            <dd className="inline">{formatDistance(distanceKm)}</dd>
          </div>
        ) : null}
        <div>
          <dt className="inline font-medium">Coordinates: </dt>
          <dd className="inline">
            {beach.latitude.toFixed(4)}, {beach.longitude.toFixed(4)}
          </dd>
        </div>
      </dl>
    </section>
  );
}
