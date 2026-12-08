'use client';

import Link from 'next/link';
import { BOOKING_PAGE_PATH } from '../lib/booking';

/**
 * Anchor that sends visitors to the doctor-choice booking page.
 */
export default function BookingLink({
  children,
  className,
  style,
  href: _ignoredHref,
  target: _ignoredTarget,
  rel: _ignoredRel,
  ...rest
}) {
  return (
    <Link href={BOOKING_PAGE_PATH} className={className} style={style} {...rest}>
      {children}
    </Link>
  );
}
