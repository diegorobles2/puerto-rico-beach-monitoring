import { useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import type { CommunityReport } from '../../types';
import { getReports } from '../../services/reportsApi';
import { formatTimestamp } from '../../utils/formatTimestamp';
import { ProfileAvatar } from '../common/ProfileAvatar';
import { Alert, AlertDescription } from '../ui/alert';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Skeleton } from '../ui/skeleton';
import { REPORT_CATEGORIES, ReportConditionForm } from './ReportConditionForm';

export function CommunityReports({ beachId, signedIn, hasProfile }: { beachId: string; signedIn: boolean; hasProfile: boolean }) {
  const [items, setItems] = useState<CommunityReport[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [composing, setComposing] = useState(false);
  const [postedMessage, setPostedMessage] = useState('');
  const composeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError('');
    void getReports(beachId, null, controller.signal).then(page => {
      if (!controller.signal.aborted) { setItems(page.items); setCursor(page.nextCursor); }
    }).catch(() => { if (!controller.signal.aborted) setError('Community reports could not be loaded. Please try again.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [beachId, revision]);
  async function loadMore() {
    setLoading(true); setError('');
    try {
      const page = await getReports(beachId, cursor);
      setItems(previous => [...previous, ...page.items.filter(item => !previous.some(existing => existing.id === item.id))]);
      setCursor(page.nextCursor);
    } catch { setError('More reports could not be loaded. Please try again.'); }
    finally { setLoading(false); }
  }
  return <section className="community-reports" aria-label="Community reports">
    <header className="reports-heading">
      <h2>Community reports</h2>
      <Button ref={composeButton} type="button" size="icon" className="report-compose-button"
        aria-label={composing ? 'Close report composer' : 'Write a report'} title={composing ? 'Close report composer' : 'Write a report'}
        aria-expanded={composing} aria-controls="report-composer" onClick={() => { setComposing(value => !value); setPostedMessage(''); }}>
        <Plus aria-hidden="true" />
      </Button>
    </header>
    <Alert role="note" variant="plain"><AlertDescription>These are unverified community posts, not official DRNA/NWS information or a swimming-safety guarantee.</AlertDescription></Alert>
    <div id="report-composer" hidden={!composing}>
    {!signedIn ? <p><a href="#account">Log in to post a report</a>. Everyone can read reports.</p>
      : !hasProfile ? <p><a href="#account">Set up your username in Account settings</a> before posting.</p>
      : <ReportConditionForm beachId={beachId} onPosted={report => {
        setItems(previous => [report, ...previous.filter(item => item.id !== report.id)]);
        setComposing(false); setPostedMessage('Your report was posted.');
        requestAnimationFrame(() => composeButton.current?.focus());
      }} />}
    </div>
    <p role="status" className="report-posted-feedback">{postedMessage}</p>
    {loading && !items.length && <div role="status">Loading community reports...<Skeleton aria-hidden="true" className="mt-3 h-24 w-full" /></div>}
    {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
    {!loading && !error && !items.length && <p>No reports for this beach yet. Be the first to share an observation.</p>}
    <ol className="report-list">{items.map(report => <li key={report.id}>
      <article aria-label={`Report by ${report.author.username}`}>
        <header className="report-author"><ProfileAvatar username={report.author.username} photoUrl={report.author.avatarUrl} />
          <div className="report-author-meta"><p className="report-username">@{report.author.username}</p><p className="report-posted">Posted <time dateTime={report.createdAt}>{formatTimestamp(report.createdAt)}</time></p></div>
          <Badge variant="secondary">{REPORT_CATEGORIES[report.category]}</Badge>
        </header>
        <p className="report-message">{report.message}</p>
      </article>
    </li>)}</ol>
    {cursor && <Button variant="outline" disabled={loading} onClick={() => void loadMore()}>Load more reports</Button>}
    {error && !cursor && <Button variant="outline" onClick={() => setRevision(value => value + 1)}>Retry reports</Button>}
  </section>;
}
