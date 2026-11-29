import { fireEvent, screen } from '@testing-library/react';

export function selectOptions(trigger: HTMLElement) {
  fireEvent.keyDown(trigger, { key: 'Enter' });
  const options = screen.getAllByRole('option');
  const labels = options.map(option => option.textContent);
  fireEvent.keyDown(screen.getByRole('listbox'), { key: 'Escape' });
  return labels;
}

export function chooseSelect(trigger: HTMLElement, value: string) {
  fireEvent.keyDown(trigger, { key: 'Enter' });
  const option = screen.getAllByRole('option').find(option => option.dataset.value === value);
  if (!option) throw new Error(`Select option not found: ${value}`);
  fireEvent.keyDown(option, { key: 'Enter' });
}
