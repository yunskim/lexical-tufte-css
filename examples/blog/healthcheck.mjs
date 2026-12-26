import {get} from 'node:http';

const origin = new URL(process.env.TUFTE_BLOG_ORIGIN ?? 'http://127.0.0.1:5192');
const request = get({
  hostname: '127.0.0.1',
  port: Number(process.env.TUFTE_BLOG_PORT ?? 5192),
  path: '/healthz',
  headers: {Host: origin.host},
  signal: AbortSignal.timeout(3000),
}, response => {
  response.resume();
  if (response.statusCode !== 200) process.exitCode = 1;
});
request.on('error', error => {
  console.error(error.message);
  process.exitCode = 1;
});
