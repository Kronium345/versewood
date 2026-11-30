import { render, screen } from '@testing-library/react-native';

import Index from '@/app/index';

// Proves the jest-expo + Testing Library harness runs (plan 01 step 1).
test('renders the placeholder home', async () => {
  await render(<Index />);
  expect(screen.getByText('Versewood')).toBeTruthy();
});
