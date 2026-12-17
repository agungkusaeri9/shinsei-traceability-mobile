/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App, { toastConfig } from '../App';

test('renders correctly and configures all toast types', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<App />);
  });

  expect(typeof toastConfig.success).toBe('function');
  expect(typeof toastConfig.error).toBe('function');
  expect(typeof toastConfig.warning).toBe('function');
  expect(typeof toastConfig.info).toBe('function');
});
