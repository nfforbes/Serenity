/**
 * Paths that skip auth middleware and use the public (light) marketing shell.
 * Keep in sync with middleware.js.
 */
const PUBLIC_EXACT = new Set([
  '/',
  '/ads',
  '/info',
  '/faq',
  '/contact',
  '/about',
  '/mental-health',
  '/depression',
  '/anxiety',
  '/bipolar-disorder',
  '/schizophrenia',
  '/suicide-prevention',
  '/testimonials',
  '/book',
  '/blog',
  '/information',
  '/unauthorized',
  '/consultation-required',
  '/privacy-policy',
  '/terms',
  '/robots.txt',
  '/llms.txt',
  '/sitemap.xml',
]);

/** Blog create/edit surfaces that use the authenticated app shell (drawer + Redux). */
export function isBlogManagePath(pathname) {
  if (!pathname) return false;
  if (pathname === '/admin/blog' || pathname.startsWith('/admin/blog/')) return true;
  if (pathname === '/blog/new' || pathname.startsWith('/blog/new/')) return true;
  if (/^\/blog\/[^/]+\/edit\/?$/.test(pathname)) return true;
  return false;
}

export function isPublicPath(pathname) {
  if (!pathname) return false;
  if (isBlogManagePath(pathname)) return false;
  return (
    PUBLIC_EXACT.has(pathname) ||
    // Public blog list + published post pages (not create/edit)
    pathname === '/blog' ||
    (pathname.startsWith('/blog/') && !isBlogManagePath(pathname)) ||
    // Public About doctor directory + profile pages
    pathname === '/about/doctors' ||
    pathname.startsWith('/about/doctors/') ||
    // List/read blog JSON for crawlers and anonymous users; POST/PUT/DELETE still enforced in route handlers
    pathname.startsWith('/api/blog') ||
    // Public doctor profiles + booking options JSON
    pathname.startsWith('/api/public/doctors') ||
    pathname.startsWith('/api/public/booking-doctors') ||
    // Calendly webhooks (signature verified in route)
    pathname.startsWith('/api/calendly/webhook') ||
    // Cron jobs (CRON_SECRET verified in route)
    pathname.startsWith('/api/cron/') ||
    // Public booking CTA config
    pathname === '/api/calendar' ||
    // Public site contact / branding
    pathname === '/api/site' ||
    // Public FAQ content
    pathname === '/api/faq' ||
    // Public Contact page maps + review
    pathname === '/api/contact-page' ||
    // Fiserv Connect payment callbacks (hash verified in routes)
    pathname.startsWith('/api/payments/notification') ||
    pathname.startsWith('/api/payments/response/') ||
    // Payment result after Fiserv browser POST (may arrive without session cookie)
    pathname === '/checkout/result'
  );
}

/** Marketing pages that use PublicTopMenu only (no sidebar drawer, no Redux for shell). */
export function isMarketingPublicSurface(pathname) {
  if (!pathname) return false;
  if (pathname === '/') return true;
  // API routes should not drive marketing shell decisions
  if (pathname.startsWith('/api/')) return false;
  // Payment result stays auth-public for Fiserv redirects, but uses the app shell
  // (drawer + Redux) like /checkout so the menu and display fill the viewport.
  if (pathname === '/checkout/result') return false;
  // Manage blog uses the app drawer (Admin/Doctor)
  if (isBlogManagePath(pathname)) return false;
  return isPublicPath(pathname);
}
