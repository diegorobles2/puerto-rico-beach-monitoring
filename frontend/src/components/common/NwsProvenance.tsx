import { formatTimestamp } from '../../utils/formatTimestamp';

export function NwsProvenance({ observedAt, retrievedAt, sourceUrl }: {
  observedAt?: string | null;
  retrievedAt: string | null;
  sourceUrl?: string;
}) {
  return <div className="source-block">
    <p>Source: NWS</p>
    {observedAt && <p>Issued: <time dateTime={observedAt}>{formatTimestamp(observedAt)}</time></p>}
    <p>Retrieved: {retrievedAt ? <time dateTime={retrievedAt}>{formatTimestamp(retrievedAt)}</time> : 'Not available'}</p>
    {sourceUrl && <a className="inline-flex min-h-6 items-center text-sky-800 underline" href={sourceUrl} target="_blank" rel="noreferrer">Read NWS source</a>}
  </div>;
}
