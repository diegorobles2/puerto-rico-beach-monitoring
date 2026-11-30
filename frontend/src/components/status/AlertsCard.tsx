import { BellRing } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/card';
import type { AlertsResponse } from '../../types';
import { NwsProvenance } from '../common/NwsProvenance';
import { formatTimestamp } from '../../utils/formatTimestamp';
import { ConditionDetails } from './ConditionDetails';
import { ConditionLoading } from './ConditionLoading';
import { Alert, AlertDescription } from '../ui/alert';

export function AlertsCard({ response, loading = false, error }: { response?: AlertsResponse; loading?: boolean; error?: string }) {
  const current = !loading && !error && response?.availability === 'available';
  return <Card asChild className="condition-card"><article aria-label="Alerts" aria-busy={loading}>
    <div className="condition-overview"><div className="condition-overview-content">
    <CardHeader className="p-0"><CardTitle asChild><h2><BellRing aria-hidden="true" />Alerts</h2></CardTitle></CardHeader><CardContent className="p-0">
    <Alert role="status" variant={current || loading ? 'plain' : 'warning'} className="mt-3"><AlertDescription className="flex flex-col gap-2">
      {loading && <p>Loading alerts...</p>}
      {error && <p>{error}. Current alerts could not be verified.</p>}
      {response?.availability === 'stale' && <p>Stale data: new alerts may be missing.</p>}
      {!loading && !error && (!response || response.availability === 'unavailable') && <p>Alert source unavailable. Current alerts are unknown.</p>}
      {current && response.status === 'no-active-alerts' && <p>No active alerts reported by the latest NWS check.</p>}
      {!current && response?.alerts?.length === 0 && <p>Current alerts are unknown.</p>}
    </AlertDescription></Alert>
    {loading && !response && <ConditionLoading />}
    {!!response?.alerts?.length && <>
      <p className="mt-3">{current ? 'Active alerts' : 'Last-known alerts (not verified as current)'}</p>
      <ul className="alert-list">
        {response.alerts.map(alert => <li key={alert.id}>
          <h3 className="font-semibold">{alert.title}</h3>
          <p>Severity: {alert.severity}</p>
        </li>)}
      </ul>
    </>}
    </CardContent></div></div>
    {response && <ConditionDetails>
      {!!response.alerts?.length && <ul className="alert-list">
        {response.alerts.map(alert => <li key={alert.id}>
          <p className="font-semibold">{alert.title}</p>
          <p className="whitespace-pre-line">{alert.description}</p>
          {alert.instruction && <p className="whitespace-pre-line">Recommended action: {alert.instruction}</p>}
          <p>Effective: <time dateTime={alert.effectiveAt}>{formatTimestamp(alert.effectiveAt)}</time></p>
          <p>Expires: <time dateTime={alert.expiresAt}>{formatTimestamp(alert.expiresAt)}</time></p>
          <NwsProvenance {...alert} />
        </li>)}
      </ul>
      }
      <NwsProvenance retrievedAt={response.retrievedAt} />
    </ConditionDetails>}
  </article></Card>;
}
