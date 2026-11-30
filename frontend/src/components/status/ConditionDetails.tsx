import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { CardFooter } from '../ui/card';

export function ConditionDetails({ children }: { children: ReactNode }) {
  return <CardFooter className="block p-0"><details className="condition-disclosure">
    <summary>
      <span className="details-closed">View details</span>
      <span className="details-open">Hide details</span>
      <ChevronDown aria-hidden="true" size={16} />
    </summary>
    <div className="condition-detail-content">{children}</div>
  </details></CardFooter>;
}
