import { useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { CommunityReport } from '../../types';
import { deleteReport } from '../../services/reportsApi';
import { formatTimestamp } from '../../utils/formatTimestamp';
import { ProfileAvatar } from '../common/ProfileAvatar';
import { Alert, AlertDescription } from '../ui/alert';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { REPORT_CATEGORIES } from './ReportConditionForm';
import { ReportComplaint } from './ReportComplaint';

// One community report. Its author (as verified by the server) can delete it after confirming.
export function ReportCard({ report, own, signedIn, onDeleted }: { report: CommunityReport; own: boolean; signedIn: boolean; onDeleted: (id: string) => void }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const deleteButton = useRef<HTMLButtonElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (confirming) cancelButton.current?.focus(); }, [confirming]);
  function cancel() {
    setConfirming(false); setError('');
    requestAnimationFrame(() => deleteButton.current?.focus());
  }
  async function confirm() {
    setPending(true); setError('');
    try {
      await deleteReport(report.beachId, report.id);
      onDeleted(report.id);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Your report could not be deleted. Please try again.');
      setPending(false);
    }
  }
  return <article aria-label={`Report by ${report.author.username}`} aria-busy={pending}>
    <header className="report-author"><ProfileAvatar username={report.author.username} photoUrl={report.author.avatarUrl} />
      <div className="report-author-meta"><p className="report-username">@{report.author.username}</p><p className="report-posted">Posted <time dateTime={report.createdAt}>{formatTimestamp(report.createdAt)}</time></p></div>
      <Badge variant="secondary">{REPORT_CATEGORIES[report.category]}</Badge>
    </header>
    <p className="report-message">{report.message}</p>
    {own && <div className="report-actions">
      {!confirming ? <Button ref={deleteButton} type="button" variant="ghost" size="sm" onClick={() => setConfirming(true)}>
        <Trash2 aria-hidden="true" />Delete
      </Button> : <div role="group" aria-label="Confirm report deletion" className="report-delete-confirm">
        <p>Delete this report? This cannot be undone.</p>
        <div className="report-delete-buttons">
          <Button type="button" variant="destructive" size="sm" disabled={pending} onClick={() => void confirm()}>{pending ? 'Deleting...' : 'Delete report'}</Button>
          <Button ref={cancelButton} type="button" variant="outline" size="sm" disabled={pending} onClick={cancel}>Cancel</Button>
        </div>
      </div>}
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
    </div>}
    {!own && <ReportComplaint beachId={report.beachId} reportId={report.id} signedIn={signedIn} />}
  </article>;
}
