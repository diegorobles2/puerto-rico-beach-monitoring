import { useState, type FormEvent } from 'react';
import type { CommunityReport } from '../../types';
import { postReport } from '../../services/reportsApi';
import { Alert, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldSet } from '../ui/field';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Textarea } from '../ui/textarea';

export const REPORT_CATEGORIES: Record<CommunityReport['category'], string> = {
  conditions: 'Beach conditions', crowds: 'Crowds', cleanliness: 'Cleanliness', parking: 'Parking', access: 'Access',
};
export function ReportConditionForm({ beachId, onPosted }: { beachId: string; onPosted: (report: CommunityReport) => void }) {
  const [category, setCategory] = useState<CommunityReport['category']>('conditions');
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent) {
    event.preventDefault(); setPending(true); setError('');
    try {
      const report = await postReport(beachId, { category, message: message.trim() });
      onPosted(report); setMessage('');
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Your report could not be posted.'); }
    finally { setPending(false); }
  }
  return <form className="report-form" onSubmit={event => void submit(event)} aria-label="Post a beach report" aria-busy={pending}>
    <h3>Share an observation</h3>
    <FieldSet disabled={pending}><FieldGroup className="gap-4">
      <Field>
        <FieldLabel htmlFor="report-category">Category</FieldLabel>
        <Select value={category} onValueChange={value => setCategory(value as CommunityReport['category'])}>
          <SelectTrigger id="report-category" data-value={category}><SelectValue /></SelectTrigger>
          <SelectContent><SelectGroup>{Object.entries(REPORT_CATEGORIES).map(([key, label]) => <SelectItem key={key} value={key} data-value={key}>{label}</SelectItem>)}</SelectGroup></SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor="report-message">Your observation</FieldLabel>
        <Textarea id="report-message" required minLength={10} maxLength={1000} value={message} onChange={event => setMessage(event.target.value)} placeholder="What did you observe at this beach?" aria-describedby="report-message-hint" />
        <FieldDescription id="report-message-hint">10–1000 characters. Share what you observed, not a swimming-safety guarantee. {message.length}/1000</FieldDescription>
      </Field>
    </FieldGroup>
    {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
    <p role="status">{pending ? 'Posting your report...' : ''}</p>
    <Button type="submit" disabled={pending || message.trim().length < 10}>Post report</Button>
    </FieldSet>
  </form>;
}
