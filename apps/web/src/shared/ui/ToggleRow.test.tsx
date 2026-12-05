import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, expect, it } from 'vitest';
import { ToggleRow } from './ToggleRow';

afterEach(cleanup);

function Harness() {
  const [on, setOn] = useState(false);
  return <ToggleRow title="Grades" description="Show Grades in the navigation bar" checked={on} onChange={setOn} />;
}

it('is a labelled switch that toggles by mouse and keyboard', async () => {
  const user = userEvent.setup();
  render(<Harness />);
  const sw = screen.getByRole('switch', { name: 'Grades' });
  expect(sw.getAttribute('aria-checked')).toBe('false');
  expect(sw.getAttribute('aria-describedby')).toBeTruthy();

  await user.click(sw);
  expect(sw.getAttribute('aria-checked')).toBe('true');

  sw.focus();
  await user.keyboard(' ');
  expect(sw.getAttribute('aria-checked')).toBe('false');
});
