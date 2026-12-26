import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout} from 'node:timers/promises';
import {request} from 'node:http';
import {startBlog} from '../examples/blog/server.mjs';

const folder = await mkdtemp(join(tmpdir(), 'tufte-p6-host-'));
const adminToken = randomBytes(32).toString('hex');
const app = await startBlog({dataDirectory: folder, adminToken, sessionLifetimeSeconds: 1});
try {
  const fetchPath = (path, options = {}) => fetch(app.origin + path, options);
  const data = {'Content-Type': 'application/json', Origin: app.origin};
  const login = (token, headers = data) => fetchPath('/admin/login', {
    method: 'POST', headers, body: JSON.stringify({token}),
  });
  const publicResponse = await fetchPath('/');
  assert.equal(publicResponse.status, 200);
  assert.match(publicResponse.headers.get('content-security-policy'), /script-src 'none'/);
  assert.match(publicResponse.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.match(publicResponse.headers.get('content-security-policy'), /frame-src https:\/\/www\.youtube-nocookie\.com https:\/\/player\.vimeo\.com/);
  assert.match(publicResponse.headers.get('content-security-policy'), /require-trusted-types-for 'script'; trusted-types 'none'/);
  assert.equal(publicResponse.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(publicResponse.headers.get('referrer-policy'), 'no-referrer');
  assert.doesNotMatch(await publicResponse.text(), /<script|admin\/assets/);
  assert.equal((await fetchPath('/healthz')).status, 200);
  const admin = await fetchPath('/admin/');
  assert.doesNotMatch(admin.headers.get('content-security-policy'), /require-trusted-types-for/);
  assert.equal((await login(adminToken, {'Content-Type': 'application/json'})).status, 403);
  assert.equal((await login(adminToken, {...data, Origin: 'https://cross-origin.example'})).status, 403);
  const session = await login(adminToken);
  const cookieHeader = session.headers.get('set-cookie');
  assert.equal(session.status, 200);
  assert.equal(session.headers.get('cache-control'), 'no-store');
  assert.match(cookieHeader, /HttpOnly; SameSite=Strict; Path=\/; Max-Age=1/);
  const cookie = cookieHeader.split(';')[0];
  assert.equal((await fetchPath('/admin/api', {headers:{Cookie:cookie}})).status, 200);
  const unsafe = await fetchPath('/admin/api', {
    method:'POST', headers: {'Content-Type':'application/json', Cookie:cookie},
    body: JSON.stringify({action:'list'}),
  });
  assert.equal(unsafe.status, 403);
  await setTimeout(1250);
  const expired = await fetchPath('/admin/api', {headers:{Cookie:cookie}});
  assert.equal(expired.status, 401);
  assert.equal((await fetchPath('/admin/recovery/example')).status, 401);
  for (let index = 0; index < 19; index++) assert.equal((await login('incorrect')).status, 403);
  assert.equal((await login(adminToken)).status, 429);
  console.log('P6 local host: public CSP and Trusted Types, headers, Origin, session expiry, ACL boundary, rate limit.');
} finally {
  await app.close();
  await rm(folder, {recursive:true, force:true});
}

const proxyFolder = await mkdtemp(join(tmpdir(), 'tufte-p6-proxy-'));
const expectedOrigin = 'https://blog.example';
const proxied = await startBlog({dataDirectory:proxyFolder, adminToken, host:'0.0.0.0',
  requestOrigin:expectedOrigin});
function localRequest(path, {host='blog.example', origin=expectedOrigin, forwardedHost}={}) {
  return new Promise((resolve, reject) => {
    const login = path === '/admin/login';
    const headers = {Host:host, Origin:origin, 'Content-Type':'application/json'};
    if (forwardedHost) headers['X-Forwarded-Host'] = forwardedHost;
    const call = request({hostname:'127.0.0.1',port:proxied.port,path,method:login?'POST':'GET',headers}, response => {
      response.resume();
      response.on('end', () => resolve(response));
    });
    call.on('error', reject);
    call.end(login ? JSON.stringify({token:adminToken}) : undefined);
  });
}
try {
  assert.equal((await localRequest('/healthz')).statusCode,200);
  assert.equal((await localRequest('/healthz',{host:'other.example',forwardedHost:'blog.example'})).statusCode,400);
  assert.equal((await localRequest('/admin/login',{origin:'http://blog.example'})).statusCode,403);
  const login = await localRequest('/admin/login');
  assert.equal(login.statusCode,200);
  assert.match(login.headers['set-cookie'][0], /; Secure$/);
  assert.equal((await localRequest('/admin/api')).statusCode,401);
  console.log('Configured proxy origin: Host and Origin guards, Secure cookie and readiness passed.');
} finally {
  await proxied.close();
  await rm(proxyFolder,{recursive:true,force:true});
}
