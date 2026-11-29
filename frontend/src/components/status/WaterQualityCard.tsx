import type { WaterQualityCondition, WaterQualityStatus } from '../../types';
import { formatTimestamp } from '../../utils/formatTimestamp';
import { Badge } from '../ui/badge';

const statusLabels: Record<WaterQualityStatus, string> = {
  suitable: 'Suitable',
  advisory: 'Advisory',
  unknown: 'Unknown',
};

export function WaterQualityCard({
  condition,
  loading = false,
  error,
}: {
  condition?: WaterQualityCondition | null;
  loading?: boolean;
  error?: string | null;
}) {
  if (loading) {
    return (
      <article className="condition-card">
        <h2 className="text-lg font-semibold text-slate-900">Water quality</h2>
        <p role="status" className="mt-3 text-sm font-medium text-sky-800">Loading water-quality status…</p>
        <p className="mt-1 text-sm text-slate-600">Checking the latest normalized source data.</p>
      </article>
    );
  }

  if (error) {
    return (
      <article className="condition-card">
        <h2 className="text-lg font-semibold text-slate-900">Water quality</h2>
        <p role="status" className="mt-3 text-sm font-semibold text-red-700">Water quality unavailable</p>
        <p className="mt-1 text-sm text-red-700">{error}</p>
      </article>
    );
  }

  if (!condition || condition.availability === 'unavailable') {
    return (
      <article className="condition-card">
        <h2 className="text-lg font-semibold text-slate-900">Water quality</h2>
        <p role="status" className="mt-3 text-sm font-semibold text-amber-800">Water quality unavailable</p>
        <p className="mt-1 text-sm text-amber-800">No recent water-quality data available.</p>
      </article>
    );
  }

  const sampleTime = condition.observedAt ? Date.parse(condition.observedAt) : NaN;
  const now = Date.now();
  const validSampleDate = !!condition.observedAt && /^\d{4}-\d{2}-\d{2}$/.test(condition.observedAt)
    && Number.isFinite(sampleTime) && new Date(sampleTime).toISOString().slice(0, 10) === condition.observedAt;
  // Also protect clients receiving an older API response or data that ages while displayed.
  const isStale = condition.availability === 'stale' || !validSampleDate || sampleTime > now
    || now - sampleTime > 48 * 60 * 60 * 1000;
  const status = isStale ? 'unknown' : condition.status ?? 'unknown';
  const historicalStatus = condition.lastKnownStatus ?? condition.status ?? 'unknown';
  const sourceName = condition.source || 'Unknown source';

  return (
    <article className="condition-card">
      <div className="condition-heading">
        <h2 className="text-lg font-semibold text-slate-900">Water quality</h2>
        <Badge
          variant="outline"
          className="status-badge"
          data-status={status}
          aria-live="polite"
        >
          {statusLabels[status]}
        </Badge>
      </div>

      <p className="mt-3 text-sm font-medium text-slate-700">
        {isStale ? 'Current water quality is unknown. Retained measurements are historical.'
          : status === 'suitable'
          ? 'The latest sample indicates suitable water quality; this is not a safety guarantee.'
          : status === 'advisory'
            ? 'Water quality is under advisory conditions.'
            : 'No current water-quality reading is available.'}
      </p>

      {isStale ? (
        <p className="condition-warning" role="status">
          Stale data: this reading is older than 48 hours or its date cannot establish freshness.
          {' '}Last-known sample status: {statusLabels[historicalStatus]} (historical).
        </p>
      ) : null}

      <dl className="measurement-grid">
        <div>
          <dt className="text-xs font-semibold uppercase text-slate-600">Enterococcus</dt>
          <dd className="mt-1 font-semibold text-slate-900">
            {condition.enterococcusValue == null
              ? 'Not reported'
              : `${condition.enterococcusQualifier === 'less-than' ? '<' : condition.enterococcusQualifier === 'greater-than' ? '>' : ''}${condition.enterococcusValue.toLocaleString()} colonies/100 mL`}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase text-slate-600">Sample type</dt>
          <dd className="mt-1 capitalize text-slate-900">{condition.samplingType ?? 'Not reported'}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase text-slate-600">Water temperature</dt>
          <dd className="mt-1 text-slate-900">{condition.temperatureCelsius == null ? 'Not reported' : `${condition.temperatureCelsius}°C`}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase text-slate-600">pH</dt>
          <dd className="mt-1 text-slate-900">{condition.ph ?? 'Not reported'}</dd>
        </div>
      </dl>

      <div className="source-block">
        <p className="font-semibold">Source</p>
        <p className="mt-1 text-sm text-slate-700">{sourceName}</p>
        {condition.sourceUrl ? (
          <a href={condition.sourceUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex min-h-6 items-center text-sm text-sky-800 underline">
            Read report
          </a>
        ) : null}
      </div>

      <dl className="sample-dates">
        <div>
          <dt className="font-medium text-slate-800">Observed</dt>
          <dd>{condition.observedAt ? <time dateTime={condition.observedAt}>{formatTimestamp(condition.observedAt)}</time> : formatTimestamp(null)}</dd>
        </div>
        <div>
          <dt className="font-medium text-slate-800">Retrieved</dt>
          <dd>
            {condition.retrievedAt ? <time dateTime={condition.retrievedAt}>{formatTimestamp(condition.retrievedAt)}</time> : formatTimestamp(null)}
          </dd>
        </div>
      </dl>

    </article>
  );
}
