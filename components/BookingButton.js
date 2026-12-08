'use client';

import Link from 'next/link';
import { Button } from '@mui/material';
import { BOOKING_PAGE_PATH } from '../lib/booking';

/** MUI Button that opens the doctor-choice booking page. */
export default function BookingButton({ children, ...props }) {
  return (
    <Button component={Link} href={BOOKING_PAGE_PATH} {...props}>
      {children}
    </Button>
  );
}
