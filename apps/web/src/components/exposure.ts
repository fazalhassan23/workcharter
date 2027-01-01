/** Addresses that only reach this machine or its own network. */
const PRIVATE = [
  /^localhost$/,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^169\.254\./,
  // IPv6 loopback, link-local and unique local
  /^\[(::1\]|fe80:|f[cd])/,
  /\.(local|lan|internal|home\.arpa)$/,
  // a bare machine name only resolves on the local network
  /^[^.[]+$/,
];

/** Whether passwords are crossing a public network without encryption. */
export function isExposed({ protocol, hostname }: { protocol: string; hostname: string }) {
  return protocol === 'http:' && !PRIVATE.some((pattern) => pattern.test(hostname));
}
