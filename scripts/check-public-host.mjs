const [pageArgument, assetArgument, ...extra] = process.argv.slice(2);
if (!pageArgument || extra.length) {
  throw Error('Usage: pnpm verify:public-host <https-page-url> [https-asset-url]');
}
if (process.env.NODE_TLS_REJECT_UNAUTHORIZED === '0') {
  throw Error('Certificate verification must be enabled.');
}

function publicURL(input) {
  const url = new URL(input);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
    throw Error('Use an HTTPS URL without credentials, query parameters, or a fragment.');
  }
  return url;
}

const page = publicURL(pageArgument);
const asset = assetArgument ? publicURL(assetArgument) : undefined;
if (asset && asset.origin !== page.origin) throw Error('Use a same-origin public asset URL.');

const recordedHeaders = ['content-type', 'content-security-policy', 'content-security-policy-report-only',
  'x-content-type-options', 'referrer-policy', 'strict-transport-security', 'cache-control'];
const assetMediaTypes = new Map([
  ['css', 'text/css'], ['woff', 'font/woff'], ['woff2', 'font/woff2'], ['svg', 'image/svg+xml'],
  ['png', 'image/png'], ['jpg', 'image/jpeg'], ['jpeg', 'image/jpeg'], ['webp', 'image/webp'],
  ['gif', 'image/gif'],
]);

async function read(url) {
  try {
    return await fetch(url, {redirect: 'manual', signal: AbortSignal.timeout(10_000)});
  } catch (error) {
    throw Error('GET ' + url.pathname + ' failed (' + (error.cause?.code ?? error.name) + ')');
  }
}

function report(url, response, issues) {
  console.log(JSON.stringify({
    url: url.href,
    status: response.status,
    headers: Object.fromEntries(recordedHeaders.map(name => [name, response.headers.get(name)])),
    issues,
  }, null, 2));
  if (issues.length) process.exitCode = 1;
}

const response = await read(page);
const issues = [];
const hasHTML = /^text\/html(?:\s*;|$)/i.test(response.headers.get('content-type') ?? '');
if (response.status !== 200) issues.push('Expected a direct HTTP 200 for the public page.');
if (!hasHTML) issues.push('Expected a text/html response.');
if (!response.headers.has('content-security-policy')) issues.push('Enforced CSP header is missing.');
if (response.headers.get('x-content-type-options')?.toLowerCase() !== 'nosniff') {
  issues.push('X-Content-Type-Options: nosniff is missing.');
}
if (response.ok && hasHTML) {
  const html = await response.text();
  if (/<[^>]+\bcontenteditable\s*=|<script\b[^>]*\bsrc\s*=\s*["'][^"']*\/admin\/assets\//i.test(html)) {
    issues.push('Public HTML contains editor controls or an administrator script.');
  }
} else {
  await response.body?.cancel();
}
report(page, response, issues);

if (asset) {
  const assetResponse = await read(asset);
  const assetIssues = [];
  const expectedType = assetMediaTypes.get(asset.pathname.split('.').at(-1)?.toLowerCase());
  const actualType = assetResponse.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (assetResponse.status !== 200) assetIssues.push('Expected a direct HTTP 200 for the public asset.');
  if (!actualType) assetIssues.push('Content-Type is missing.');
  else if (expectedType && actualType !== expectedType) {
    assetIssues.push('Expected Content-Type ' + expectedType + ' for the public asset.');
  }
  if (assetResponse.headers.get('x-content-type-options')?.toLowerCase() !== 'nosniff') {
    assetIssues.push('X-Content-Type-Options: nosniff is missing on the asset response.');
  }
  await assetResponse.body?.cancel();
  report(asset, assetResponse, assetIssues);
}
