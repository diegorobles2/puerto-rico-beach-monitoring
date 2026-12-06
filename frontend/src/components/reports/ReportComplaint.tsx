import { useEffect, useRef, useState } from 'react';
import { Flag } from 'lucide-react';
import { flagReport } from '../../services/reportsApi';
import { Button } from '../ui/button';
import { Field, FieldLabel } from '../ui/field';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Alert, AlertDescription } from '../ui/alert';

const reasons = { harassment: 'Harassment or abuse', spam: 'Spam or advertising', 'personal-information': 'Personal information', 'misleading-safety': 'Misleading safety claim', other: 'Other concern' };

export function ReportComplaint({ beachId, reportId, signedIn }: { beachId: string; reportId: string; signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const button = useRef<HTMLButtonElement>(null);
  const select = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (open && signedIn) select.current?.focus(); }, [open, signedIn]);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setPending(true); setError('');
    try {
      await flagReport(beachId, reportId, reason);
      setSent(true); setOpen(false);
      requestAnimationFrame(() => button.current?.focus());
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Your complaint could not be sent. Please try again.'); }
    finally { setPending(false); }
  }
  return <div className="report-actions">
    <Button ref={button} type="button" variant="ghost" size="sm" aria-expanded={open} onClick={() => { if (!sent) setOpen(value => !value); }}>
      <Flag aria-hidden="true" />{sent ? 'Reported' : 'Report'}
    </Button>
    {open && (!signedIn ? <p><a href="#account">Log in to report this post</a>.</p> : <form onSubmit={event => void submit(event)} aria-label="Report inappropriate post" aria-busy={pending} className="report-delete-confirm">
      <Field>
        <FieldLabel htmlFor={`complaint-${reportId}`}>Reason for reporting</FieldLabel>
        <Select value={reason} onValueChange={setReason} disabled={pending}>
          <SelectTrigger ref={select} id={`complaint-${reportId}`}><SelectValue placeholder="Choose a reason" /></SelectTrigger>
          <SelectContent><SelectGroup>{Object.entries(reasons).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectGroup></SelectContent>
        </Select>
      </Field>
      <p>Only the team can see your complaint. Reporting does not automatically remove the post.</p>
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      <div className="report-delete-buttons">
        <Button type="submit" size="sm" disabled={!reason || pending}>{pending ? 'Sending...' : 'Send complaint'}</Button>
        <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => { setOpen(false); setError(''); requestAnimationFrame(() => button.current?.focus()); }}>Cancel</Button>
      </div>
    </form>)}
    <p role="status">{sent ? 'Complaint sent for team review.' : pending ? 'Sending complaint...' : ''}</p>
  </div>;
}
