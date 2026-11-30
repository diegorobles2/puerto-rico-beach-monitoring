import { Droplets } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/card';
import type { WaterQualityCondition, WaterQualityStatus } from '../../types';
import { formatTimestamp } from '../../utils/formatTimestamp';
import { Badge } from '../ui/badge';
import { ConditionDetails } from './ConditionDetails';
import { ConditionLoading } from './ConditionLoading';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';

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
      <Card asChild className="condition-card"><article>
        <CardHeader className="p-0"><CardTitle asChild><h2><Droplets aria-hidden="true" />Water quality</h2></CardTitle></CardHeader><CardContent className="p-0">
        <p role="status" className="mt-3 text-sm font-medium text-sky-800">Loading water-quality status…</p>
        <p className="mt-1 text-sm text-slate-600">Checking the latest normalized source data.</p>
        <ConditionLoading />
      </CardContent></article></Card>
    );
  }

  if (error) {
    return (
      <Card asChild className="condition-card"><article>
        <CardHeader className="p-0"><CardTitle asChild><h2><Droplets aria-hidden="true" />Water quality</h2></CardTitle></CardHeader><CardContent className="p-0">
        <Alert variant="destructive" role="status" className="mt-3">
          <AlertTitle>Water quality unavailable</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </CardContent></article></Card>
    );
  }

  if (!condition || condition.availability === 'unavailable') {
    return (
      <Card asChild className="condition-card"><article>
        <CardHeader className="p-0"><CardTitle asChild><h2><Droplets aria-hidden="true" />Water quality</h2></CardTitle></CardHeader><CardContent className="p-0">
        <Alert variant="warning" role="status" className="mt-3">
          <AlertTitle>Water quality unavailable</AlertTitle>
          <AlertDescription>No recent water-quality data available.</AlertDescription>
        </Alert>
      </CardContent></article></Card>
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
    <Card asChild className="condition-card"><article>
      <div className="condition-overview"><div className="condition-overview-content">
      <CardHeader className="condition-heading flex-row p-0">
        <CardTitle asChild><h2><Droplets aria-hidden="true" />Water quality</h2></CardTitle>
        <Badge
          variant="outline"
          className="status-badge"
          data-status={status}
          aria-live="polite"
        >
          {statusLabels[status]}
        </Badge>
      </CardHeader><CardContent className="p-0">

      <p className="mt-3 text-sm font-medium text-slate-700">
        {isStale ? 'Current water quality is unknown. Retained measurements are historical.'
          : status === 'suitable'
          ? 'The latest sample indicates suitable water quality; this is not a safety guarantee.'
          : status === 'advisory'
            ? 'Water quality is under advisory conditions.'
            : 'No current water-quality reading is available.'}
      </p>

      {isStale ? (
        <Alert variant="warning" className="mt-3" role="status"><AlertDescription>
          Stale data: this reading is older than 48 hours or its date cannot establish freshness.
          {' '}Last-known sample status: {statusLabels[historicalStatus]} (historical).
        </AlertDescription></Alert>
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
          <dt>Observed</dt>
          <dd>{condition.observedAt ? <time dateTime={condition.observedAt}>{formatTimestamp(condition.observedAt)}</time> : formatTimestamp(null)}</dd>
        </div>
      </dl>

      </CardContent></div></div>
      <ConditionDetails>
      <dl className="measurement-grid">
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
          <dt className="font-medium text-slate-800">Retrieved</dt>
          <dd>
            {condition.retrievedAt ? <time dateTime={condition.retrievedAt}>{formatTimestamp(condition.retrievedAt)}</time> : formatTimestamp(null)}
          </dd>
        </div>
      </dl>
      </ConditionDetails>
    </article></Card>
  );
}
