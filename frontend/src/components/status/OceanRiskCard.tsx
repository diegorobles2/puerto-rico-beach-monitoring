import { Waves } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/card';
import type { OceanRiskResponse } from '../../types';
import { NwsProvenance } from '../common/NwsProvenance';
import { Badge } from '../ui/badge';
import { ConditionDetails } from './ConditionDetails';
import { ConditionLoading } from './ConditionLoading';
import { Alert, AlertDescription } from '../ui/alert';

export function OceanRiskCard({ condition, loading = false, error }: { condition?: OceanRiskResponse; loading?: boolean; error?: string }) {
  const historical = loading || !!error || condition?.availability === 'stale';
  const current = !historical && condition?.availability === 'available';
  return (
    <Card asChild className="condition-card"><article aria-label="Ocean risk" aria-busy={loading}>
      <div className="condition-overview"><div className="condition-overview-content">
      <CardHeader className="condition-heading flex-row p-0">
        <CardTitle asChild><h2><Waves aria-hidden="true" />Ocean risk</h2></CardTitle>
        <Badge variant="outline" className="status-badge" data-status={current ? condition.status : 'unknown'}>{current ? condition.status : 'unknown'}</Badge>
      </CardHeader><CardContent className="p-0">
      <Alert role="status" variant={current || loading ? 'plain' : 'warning'} className="mt-3"><AlertDescription className="flex flex-col gap-2">
        {loading && <p>Loading ocean risk...</p>}
        {error && <p>{error}. Current risk could not be verified.</p>}
        {condition?.availability === 'stale' && <p>Stale data: current ocean risk is unknown.</p>}
        <p className="risk-summary">Current rip-current risk: {current ? condition.status : 'unknown'}</p>
        {historical && condition && <p>Last-known risk: {condition.lastKnownStatus ?? condition.status} (historical)</p>}
        {!loading && !error && (!condition || condition.availability === 'unavailable') && <p>Ocean risk unavailable. No usable published risk is available for this beach.</p>}
      </AlertDescription></Alert>
      {loading && !condition && <ConditionLoading />}
      <p className="safety-note">Low risk does not mean swimming is safe.</p>
      </CardContent></div></div>
      {condition && <ConditionDetails>
        <p className="mt-3">{condition.summary}</p>
        {condition.forecastPeriod && <p>Forecast period: {condition.forecastPeriod}</p>}
        <NwsProvenance {...condition} />
      </ConditionDetails>}
    </article></Card>
  );
}
