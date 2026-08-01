'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAppSelector } from '../store/hooks';

/**
 * Protect routes based on schedule completion / upcoming appointment.
 * Softened: allow dashboard & appointments once any scheduled flag is set,
 * and do not trap users who only have past appointments forever.
 */
export function useScheduleProtection() {
  const router = useRouter();
  const scheduleCompleted = useAppSelector((state) => state.appointment.isScheduleCompleted);
  const isScheduled = useAppSelector((state) => state.user.isScheduled);
  const appointmentLoaded = useAppSelector((state) => state.appointment.appointmentLoaded);
  const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';

  useEffect(() => {
    if (!appointmentLoaded) {
      return;
    }
    const allowedWithoutSchedule = [
      '/schedule',
      '/',
      '/appointments',
      '/checkout',
      '/lab-results',
      '/api',
    ];
    const isAllowed = allowedWithoutSchedule.some(
      (p) => currentPath === p || currentPath.startsWith(`${p}/`)
    );

    if (!scheduleCompleted && !isScheduled && !isAllowed) {
      router.push('/schedule');
    }
  }, [scheduleCompleted, isScheduled, currentPath, router, appointmentLoaded]);

  return { scheduleCompleted };
}

/**
 * Prevent re-access to schedule page when already completed / has upcoming booking.
 */
export function useScheduleRedirect() {
  const router = useRouter();
  const scheduleCompleted = useAppSelector((state) => state.appointment.isScheduleCompleted);
  const isScheduled = useAppSelector((state) => state.user.isScheduled);
  const appointmentLoaded = useAppSelector((state) => state.appointment.appointmentLoaded);
  const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';

  useEffect(() => {
    if (!appointmentLoaded) {
      return;
    }
    if ((scheduleCompleted || isScheduled) && currentPath === '/schedule') {
      router.push('/dashboard');
    }
  }, [scheduleCompleted, isScheduled, currentPath, router, appointmentLoaded]);

  return { scheduleCompleted };
}
