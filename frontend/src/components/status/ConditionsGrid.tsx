import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Columns3, LayoutGrid } from 'lucide-react';
import { Button } from '../ui/button';
import { cn } from '../../lib/utils';

export function ConditionsGrid({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [carousel, setCarousel] = useState(false);
  const [position, setPosition] = useState({ index: 0, count: 0 });
  const updatePosition = useCallback(() => {
    const grid = ref.current;
    if (!grid) return;
    const cards = [...grid.children] as HTMLElement[];
    const left = grid.getBoundingClientRect().left;
    const nearest = cards.reduce((best, card, index) =>
      Math.abs(card.getBoundingClientRect().left - left) < Math.abs(cards[best].getBoundingClientRect().left - left) ? index : best, 0);
    setPosition(previous => previous.index === nearest && previous.count === cards.length
      ? previous : { index: nearest, count: cards.length });
  }, []);
  const move = (direction: number) => {
    const grid = ref.current;
    const card = grid?.children[position.index + direction] as HTMLElement | undefined;
    if (grid && card) grid.scrollBy({ left: card.getBoundingClientRect().left - grid.getBoundingClientRect().left,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };
  useLayoutEffect(() => {
    const grid = ref.current;
    if (!grid) return;
    const summaries = [...grid.querySelectorAll<HTMLElement>('.condition-overview-content')];
    const measure = () => {
      const height = Math.max(204, ...summaries.map(summary => summary.getBoundingClientRect().height));
      grid.style.setProperty('--condition-overview-height', `${Math.ceil(height)}px`);
    };
    measure();
    updatePosition();
    const observer = new ResizeObserver(() => { measure(); updatePosition(); });
    observer.observe(grid);
    summaries.forEach(summary => observer.observe(summary));
    return () => observer.disconnect();
  }, [children, carousel, updatePosition]);
  return <>
    <div className="conditions-layout-toolbar">
      <Button variant="ghost" size="sm" aria-controls="beach-conditions" aria-pressed={carousel}
        onClick={() => { setCarousel(value => !value); if (ref.current) ref.current.scrollLeft = 0; }}>
        {carousel ? <LayoutGrid aria-hidden="true" /> : <Columns3 aria-hidden="true" />}
        {carousel ? 'Grid view' : 'Row view'}
      </Button>
      {carousel && <div className="conditions-carousel-controls">
        <span aria-live="polite" aria-atomic="true">{position.index + 1} / {position.count}</span>
        <Button variant="outline" size="icon" aria-label="Previous condition card" aria-controls="beach-conditions" disabled={position.index === 0} onClick={() => move(-1)}><ArrowLeft aria-hidden="true" /></Button>
        <Button variant="outline" size="icon" aria-label="Next condition card" aria-controls="beach-conditions" disabled={position.index >= position.count - 1} onClick={() => move(1)}><ArrowRight aria-hidden="true" /></Button>
      </div>}
    </div>
    <div ref={ref} id="beach-conditions" tabIndex={-1} aria-label="Beach conditions" role="region"
      onScroll={carousel ? updatePosition : undefined} className={cn('conditions-grid', carousel && 'conditions-carousel')}>
    {children}
  </div></>;
}
