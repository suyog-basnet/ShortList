// End-to-end smoke test against a running API + fake Gemini.
//   node test/smoke.mjs   (env: API=http://localhost:3000/api/v1 FIXTURES=/tmp/fixtures FAKE=http://localhost:4010)
import { readFileSync } from 'node:fs';

const API = process.env.API ?? 'http://localhost:3000/api/v1';
const HEALTH = API.replace(/\/api\/v1$/, '/health');
const FX = process.env.FIXTURES ?? '/tmp/fixtures';
const FAKE = process.env.FAKE ?? 'http://localhost:4010';
let pass = 0, fail = 0;

const check = (name, cond, extra = '') => {
  if (cond) { pass++; console.log(`  ok   ${name}`); } else { fail++; console.log(`  FAIL ${name} ${extra}`); }
};
async function call(method, path, { token, json, form, base = API } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let body;
  if (json) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(json); }
  if (form) body = form;
  const res = await fetch(base + path, { method, headers, body });
  let data = null;
  try { data = await res.json(); } catch {}
  return { status: res.status, body: data, data: data?.data };
}
const pdfForm = (file, extra = {}) => {
  const f = new FormData();
  f.append('file', new Blob([readFileSync(`${FX}/${file}`)], { type: 'application/pdf' }), file);
  for (const [k, v] of Object.entries(extra)) f.append(k, v);
  return f;
};
const mode = (m) => fetch(`${FAKE}/__mode`, { method: 'POST', body: JSON.stringify({ mode: m }) });
async function poll(path, token) {
  for (let i = 0; i < 40; i++) {
    const r = await call('GET', path, { token });
    if (r.data && r.data.status !== 'processing') return r;
    await new Promise((r) => setTimeout(r, 250));
  }
  return { data: { status: 'timeout' } };
}

const email = `jane${Date.now()}@example.com`;
const pw = 'correct horse battery';

console.log('health / auth guard');
let r = await call('GET', '', { base: HEALTH });
check('health 200 with db up', r.status === 200 && r.data.db === 'up' && r.data.aiProvider === 'configured', JSON.stringify(r.body));
r = await call('GET', '/resume');
check('unauthenticated -> 401', r.status === 401);
r = await call('GET', '/resume', { token: 'garbage' });
check('garbage token -> 401', r.status === 401);

console.log('auth');
r = await call('POST', '/auth/register', { json: { email, password: 'short', fullName: 'Jane' } });
check('weak password -> 400', r.status === 400);
r = await call('POST', '/auth/register', { json: { email: email.toUpperCase(), password: pw, fullName: ' Jane Doe ' } });
check('register -> 201 with tokens', r.status === 201 && r.data.accessToken && r.data.refreshToken && r.data.user.fullName === 'Jane Doe', JSON.stringify(r.body));
let session = r.data;
r = await call('POST', '/auth/register', { json: { email, password: pw, fullName: 'Dup' } });
check('duplicate email (case-insensitive) -> 409', r.status === 409);
r = await call('POST', '/auth/login', { json: { email, password: 'wrong password!' } });
check('wrong password -> 401', r.status === 401);
r = await call('POST', '/auth/login', { json: { email: 'nobody@example.com', password: pw } });
check('unknown user -> 401 (same message)', r.status === 401);
r = await call('POST', '/auth/login', { json: { email, password: pw } });
check('login -> 200', r.status === 200 && r.data.accessToken);
session = r.data;
const oldRefresh = session.refreshToken;
r = await call('POST', '/auth/refresh', { json: { refreshToken: oldRefresh } });
check('refresh -> new tokens', r.status === 200 && r.data.refreshToken !== oldRefresh);
const rotated = r.data;
r = await call('POST', '/auth/refresh', { json: { refreshToken: oldRefresh } });
check('re-using rotated refresh token -> 401', r.status === 401);
r = await call('POST', '/auth/refresh', { json: { refreshToken: rotated.refreshToken } });
check('reuse detection revoked the whole family', r.status === 401);
r = await call('POST', '/auth/refresh', { json: { refreshToken: session.accessToken } });
check('access token is not accepted as refresh token', r.status === 401);
r = await call('POST', '/auth/login', { json: { email, password: pw } });
session = r.data;
const T = session.accessToken;
r = await call('POST', '/auth/logout', { json: { refreshToken: session.refreshToken } });
check('logout -> 200', r.status === 200);
r = await call('POST', '/auth/refresh', { json: { refreshToken: session.refreshToken } });
check('refresh after logout -> 401', r.status === 401);

console.log('users');
r = await call('GET', '/users/me', { token: T });
check('GET /users/me', r.status === 200 && r.data.email === email.toLowerCase() && !('passwordHash' in r.data));
r = await call('PATCH', '/users/me', { token: T, json: { fullName: 'Jane Q Doe' } });
check('PATCH /users/me', r.status === 200 && r.data.fullName === 'Jane Q Doe');

console.log('resume upload');
r = await call('POST', '/resume/upload', { token: T, form: new FormData() });
check('no file -> 400', r.status === 400);
r = await call('POST', '/resume/upload', { token: T, form: pdfForm('fake.pdf') });
check('wrong magic bytes -> 415', r.status === 415, JSON.stringify(r.body));
r = await call('POST', '/resume/upload', { token: T, form: pdfForm('big.pdf') });
check('oversized -> 413', r.status === 413, String(r.status));
r = await call('POST', '/resume/upload', { token: T, form: pdfForm('resume.pdf') });
check('text PDF -> 201, not scanned', r.status === 201 && r.data.isScanned === false && !('extractedText' in r.data), JSON.stringify(r.body));
const resumeId = r.data.id;
r = await call('POST', '/resume/upload', { token: T, form: pdfForm('scanned.pdf') });
check('scanned PDF -> OCR -> 201, isScanned', r.status === 201 && r.data.isScanned === true, JSON.stringify(r.body));
const scannedId = r.data?.id;
r = await call('GET', '/resume', { token: T });
check('list resumes (2)', r.status === 200 && r.data.length === 2);
r = await call('GET', '/resume/not-a-uuid', { token: T });
check('invalid uuid -> 400', r.status === 400);

console.log('analysis / ats');
r = await call('POST', '/analysis', { token: T, json: { resumeId } });
check('create analysis -> processing', r.status === 201 && r.data.status === 'processing');
const analysisId = r.data.id;
r = await poll(`/analysis/${analysisId}`, T);
check('analysis completes with clamped/coerced scores', r.data.status === 'completed' && r.data.grammarScore === 88 && r.data.readabilityScore === 82 && r.data.professionalismScore === 90 && r.data.overallScore === 87 && !('rawAiResponse' in r.data), JSON.stringify(r.data));
r = await call('POST', '/ats', { token: T, json: { resumeId } });
const atsId = r.data.id;
r = await poll(`/ats/${atsId}`, T);
check('ATS completes', r.data.status === 'completed' && r.data.atsScore === 78 && r.data.keywordDensity.Python === 3);
r = await call('GET', `/ats/resume/${resumeId}`, { token: T });
check('latest ATS for resume', r.status === 200 && r.data.id === atsId);
r = await call('POST', `/analysis/${analysisId}/rewrite`, { token: T, json: { sections: ['Helped with backend development tasks'] } });
check('rewrite', r.status === 201 && r.data.rewrites[0].rewritten.includes('[X%]'), JSON.stringify(r.body));
r = await call('POST', `/analysis/${analysisId}/rewrite`, { token: T, json: { sections: [] } });
check('rewrite with empty list -> 400', r.status === 400);

console.log('job description / comparison');
r = await call('POST', '/job/upload', { token: T, json: {} });
check('JD with nothing -> 400', r.status === 400);
r = await call('POST', '/job/upload', { token: T, json: { text: 'too short' } });
check('JD too short -> 422', r.status === 422);
r = await call('POST', '/job/upload', { token: T, json: { text: 'We need a backend engineer with strong Python, PostgreSQL and Docker experience. '.repeat(3), companyName: 'Nimbus', roleTitle: 'Backend Intern' } });
check('JD text -> 201', r.status === 201 && r.data.sourceType === 'text' && !('extractedText' in r.data));
const jobId = r.data.id;
r = await call('POST', '/job/upload', { token: T, form: pdfForm('job.pdf', { companyName: 'PDF Co' }) });
check('JD pdf -> 201', r.status === 201 && r.data.sourceType === 'pdf' && r.data.companyName === 'PDF Co', JSON.stringify(r.body));
r = await call('POST', '/comparison', { token: T, json: { resumeId, jobDescriptionId: jobId } });
const cmpId = r.data.id;
r = await poll(`/comparison/${cmpId}`, T);
check('comparison completes with category details', r.data.status === 'completed' && r.data.overallMatchScore === 71 && r.data.categoryDetails.education.resume.includes('BSc'), JSON.stringify(r.data));

console.log('interview / cover letter / career');
r = await call('POST', '/interview', { token: T, json: { resumeId, jobDescriptionId: jobId, category: 'technical' } });
check('interview questions (category pinned)', r.status === 201 && r.data.length === 4 && r.data.every((q) => q.category === 'technical'), JSON.stringify(r.body));
r = await call('GET', `/interview/resume/${resumeId}`, { token: T });
check('list interview questions', r.status === 200 && r.data.length === 4);
r = await call('POST', '/cover-letter', { token: T, json: { resumeId, jobDescriptionId: jobId, companyName: 'Nimbus', roleTitle: 'Backend Intern', tone: 'formal' } });
check('cover letter', r.status === 201 && r.data.content.startsWith('Dear Hiring Manager'));
const letterId = r.data.id;
r = await call('GET', `/cover-letter/${letterId}`, { token: T });
check('get cover letter', r.status === 200);
r = await call('POST', '/cover-letter', { token: T, json: { resumeId, companyName: 'X', roleTitle: 'Y', tone: 'rude' } });
check('invalid tone -> 400', r.status === 400);
r = await call('POST', '/career-advice', { token: T, json: { resumeId } });
check('career advice', r.status === 201 && r.data.suggestedCareerPath.includes('Backend'));
const careerId = r.data.id;

console.log('history / dashboard');
r = await call('POST', '/ats', { token: T, json: { resumeId } });
await poll(`/ats/${r.data.id}`, T);
r = await call('GET', '/history?page=1&limit=10', { token: T });
const items = r.data.items;
check('history has analysis+2 ats+comparison', r.status === 200 && r.data.total === 4 && items.length === 4, JSON.stringify(r.data));
check('history carries resumeName/referenceId', items.every((i) => i.resumeName === 'resume.pdf' && i.referenceId));
const atsItems = items.filter((i) => i.snapshotType === 'ats');
check('delta null for first ATS, number for second', atsItems.some((i) => i.delta === null) && atsItems.some((i) => i.delta === 0));
r = await call('GET', `/history/compare?a=${atsItems[0].id}&b=${atsItems[1].id}`, { token: T });
check('history compare same type', r.status === 200 && r.data.scoreDiff === 0 && r.data.a.details.atsScore === 78 && !('rawAiResponse' in r.data.a.details));
r = await call('GET', `/history/compare?a=${atsItems[0].id}&b=${items.find((i) => i.snapshotType === 'comparison').id}`, { token: T });
check('history compare mixed types -> 400', r.status === 400);
r = await call('GET', '/dashboard/summary', { token: T });
check('dashboard summary', r.status === 200 && r.data.totalResumes === 2 && r.data.averageAtsScore === 78 && r.data.averageMatchScore === 71 && r.data.totalAnalyses === 4 && r.data.latest.atsScore === 78 && r.data.latest.grammarScore === 88, JSON.stringify(r.data));
r = await call('GET', '/dashboard/trends?range=30d', { token: T });
check('dashboard trends (one day, both series)', r.status === 200 && r.data.length === 1 && r.data[0].atsScore === 78 && r.data[0].matchScore === 71, JSON.stringify(r.data));
r = await call('GET', '/dashboard/trends?range=1y', { token: T });
check('bad range -> 400', r.status === 400);

console.log('tenant isolation');
r = await call('POST', '/auth/register', { json: { email: `eve${Date.now()}@example.com`, password: pw, fullName: 'Eve' } });
const E = r.data.accessToken;
for (const [name, path] of [['resume', `/resume/${resumeId}`], ['analysis', `/analysis/${analysisId}`], ['ats', `/ats/${atsId}`], ['comparison', `/comparison/${cmpId}`], ['job', `/job/${jobId}`], ['cover letter', `/cover-letter/${letterId}`], ['career advice', `/career-advice/${careerId}`], ['interview list', `/interview/resume/${resumeId}`], ['latest ats', `/ats/resume/${resumeId}`]]) {
  r = await call('GET', path, { token: E });
  check(`other user cannot read ${name} -> 404`, r.status === 404, String(r.status));
}
r = await call('POST', '/analysis', { token: E, json: { resumeId } });
check("other user cannot analyse my resume -> 404", r.status === 404);
r = await call('POST', '/comparison', { token: E, json: { resumeId, jobDescriptionId: jobId } });
check("other user cannot compare with my resume/JD -> 404", r.status === 404);
r = await call('DELETE', `/resume/${resumeId}`, { token: E });
check("other user cannot delete my resume -> 404", r.status === 404);
r = await call('GET', '/history', { token: E });
check("other user's history is empty", r.data.total === 0);

console.log('AI failure handling');
await mode('bad_json_once');
r = await call('POST', '/career-advice', { token: T, json: { resumeId } });
check('malformed JSON from model is retried transparently', r.status === 201);
await mode('http500_once');
r = await call('POST', '/career-advice', { token: T, json: { resumeId } });
check('provider 500 is retried with backoff', r.status === 201);
await mode('always_500');
r = await call('POST', '/career-advice', { token: T, json: { resumeId } });
check('persistent provider failure -> 502 (no stack leak)', r.status === 502 && !JSON.stringify(r.body).includes('at '), JSON.stringify(r.body));
r = await call('POST', '/analysis', { token: T, json: { resumeId } });
const failedId = r.data.id;
r = await poll(`/analysis/${failedId}`, T);
check('background job marks itself failed', r.data.status === 'failed');
await mode('ok');

console.log('password change / delete');
r = await call('PATCH', '/users/me/password', { token: T, json: { currentPassword: 'nope nope nope', newPassword: 'another good pass' } });
check('wrong current password -> 401', r.status === 401);
r = await call('POST', '/auth/login', { json: { email, password: pw } });
const preChange = r.data;
r = await call('PATCH', '/users/me/password', { token: T, json: { currentPassword: pw, newPassword: 'another good pass' } });
check('change password -> 200', r.status === 200);
r = await call('POST', '/auth/refresh', { json: { refreshToken: preChange.refreshToken } });
check('password change revokes other sessions', r.status === 401);
r = await call('POST', '/auth/login', { json: { email, password: 'another good pass' } });
check('login with new password', r.status === 200);
const T2 = r.data.accessToken;
r = await call('DELETE', `/resume/${scannedId}`, { token: T2 });
check('delete resume', r.status === 200);
r = await call('GET', `/resume/${scannedId}`, { token: T2 });
check('deleted resume is gone', r.status === 404);
r = await call('DELETE', '/users/me', { token: T2 });
check('delete account', r.status === 200);
r = await call('GET', '/users/me', { token: T2 });
check('token of deleted account rejected', r.status === 401);
r = await call('POST', '/auth/login', { json: { email, password: 'another good pass' } });
check('deleted account cannot log in', r.status === 401);

console.log('rate limiting');
let limited = false;
for (let i = 0; i < 14; i++) {
  r = await call('POST', '/auth/login', { json: { email: 'x@example.com', password: 'whatever12' } });
  if (r.status === 429) { limited = true; break; }
}
check('login is rate limited -> 429', limited);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
