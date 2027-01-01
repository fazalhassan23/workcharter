import { createServer } from 'node:net';

/** Just enough of SMTP to receive what is sent and keep it. */
export async function startMailServer() {
  const messages: string[] = [];
  const server = createServer((socket) => {
    let buffer = '';
    let inData = false;
    socket.write('220 test\r\n');
    socket.on('data', (chunk) => {
      buffer += chunk.toString();
      let end = buffer.indexOf(inData ? '\r\n.\r\n' : '\r\n');
      while (end >= 0) {
        if (inData) {
          messages.push(buffer.slice(0, end));
          buffer = buffer.slice(end + 5);
          inData = false;
          socket.write('250 ok\r\n');
        } else {
          const command = buffer.slice(0, end).toUpperCase();
          buffer = buffer.slice(end + 2);
          inData = command === 'DATA';
          socket.write(inData ? '354 go on\r\n' : '250 ok\r\n');
        }
        end = buffer.indexOf(inData ? '\r\n.\r\n' : '\r\n');
      }
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (typeof address !== 'object' || !address) throw new Error('No port to listen on');
  return {
    url: `smtp://127.0.0.1:${address.port}`,
    messages,
    stop: () => server.close(),
  };
}
