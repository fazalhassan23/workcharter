import { describe, expect, it } from 'vitest';
import { isExposed } from './exposure.js';

const over = (protocol: string) => (hostname: string) => isExposed({ protocol, hostname });

describe('isExposed', () => {
  it('warns about plain HTTP on a public address', () => {
    const addresses = ['work.example.com', '203.0.113.9', '172.32.0.1', '[2001:db8::1]'];
    expect(addresses.filter(over('http:'))).toEqual(addresses);
    expect(addresses.filter(over('https:'))).toEqual([]);
  });

  it('is quiet on this machine and its own network', () => {
    const addresses = ['localhost', '127.0.0.1', '10.1.2.3', '192.168.1.20', '172.20.0.5'];
    const named = ['tracker', 'nas.local', '[::1]', '[fd12:3456::1]'];
    expect([...addresses, ...named].filter(over('http:'))).toEqual([]);
  });
});
