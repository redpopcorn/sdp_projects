import { describe, it, expect } from 'vitest';
import { app } from './index.js';

describe('Backend Foundation Sanity Test', () => {
  it('should initialize express app successfully', () => {
    expect(app).toBeDefined();
  });

  it('passes dummy assertion for CI pipeline check', () => {
    const sum = 1 + 1;
    expect(sum).toBe(2);
  });
});
