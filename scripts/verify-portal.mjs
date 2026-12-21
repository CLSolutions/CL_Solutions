// Uso:
//   node scripts/verify-portal.mjs
//   BASE_URL=https://clsolutions05.vercel.app node scripts/verify-portal.mjs

const BASE_URL = (process.env.BASE_URL ?? 'http://localhost:3000').replace(/\/+$/, '');

const PUBLIC_ROUTES = ['/', '/login', '/register', '/forgot-password', '/reset-password'];

const PROTECTED_DASHBOARD_ROUTES = [
  '/dashboard/admin',
  '/dashboard/admin/inventario',
  '/dashboard/admin/backups',
  '/dashboard/admin/asistente-ia',
  '/dashboard/ceo',
  '/dashboard/coo',
  '/dashboard/cto',
  '/dashboard/desarrollador',
  '/dashboard/soporte',
  '/dashboard/ventas',
  '/dashboard/rrhh',
  '/dashboard/marketing',
  '/dashboard/cliente',
];

let passed = 0;
let failed = 0;

function report(ok, label, detail = '') {
  if (ok) {
    passed += 1;
    console.log(`[PASS] ${label}${detail ? ` — ${detail}` : ''}`);
  } else {
    failed += 1;
    console.error(`[FAIL] ${label}${detail ? ` — ${detail}` : ''}`);
  }
}

async function checkPublicRoutes() {
  for (const path of PUBLIC_ROUTES) {
    const res = await fetch(`${BASE_URL}${path}`, { redirect: 'manual' });
    report(res.status === 200, `GET ${path}`, `status=${res.status}`);
  }
}

async function checkProtectedRedirects() {
  for (const path of PROTECTED_DASHBOARD_ROUTES) {
    const res = await fetch(`${BASE_URL}${path}`, { redirect: 'manual' });
    const location = res.headers.get('location') ?? '';
    const isRedirectToLogin =
      (res.status === 302 || res.status === 307 || res.status === 308) &&
      location.includes('/login');
    report(isRedirectToLogin, `RBAC ${path}`, `status=${res.status} location=${location}`);
  }
}

async function checkPasswordResetContracts() {
  const forgotRes = await fetch(`${BASE_URL}/api/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'no-existe@clsolutions.test' }),
  });
  report(forgotRes.status === 200, 'POST /api/auth/forgot-password (anti-enumeración)', `status=${forgotRes.status}`);

  const invalidTokenRes = await fetch(`${BASE_URL}/api/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: '0'.repeat(64), password: 'NuevaPassword123!' }),
  });
  report(invalidTokenRes.status === 400, 'POST /api/auth/reset-password (token inválido)', `status=${invalidTokenRes.status}`);
}

async function main() {
  console.log(`\nEjecutando verificación contra: ${BASE_URL}\n`);
  await checkPublicRoutes();
  await checkProtectedRedirects();
  await checkPasswordResetContracts();
  console.log(`\nResumen: ${passed} aprobadas, ${failed} fallidas.\n`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('[ERROR_FATAL]', err);
  process.exit(1);
});