'use client';

import Image from 'next/image';
import { useBookingUrl, DEFAULT_BOOKING_URL } from '../../hooks/useBookingUrl';
import styles from './home-static.module.css';

const HERO_IMAGE = '/images/home-hero-beach.webp';

/** Full-viewport opener — background photo, Serenitì wordmark + tagline. */
export default function HomeHeroBackdropStatic() {
  const { bookingUrl } = useBookingUrl();

  return (
    <section
      className={`${styles.heroBackdrop} home-snap-section`}
      aria-label="Serenitì by LuKaria — mental health care for Jamaica"
    >
      <div className={styles.heroBackdropImgHolder}>
        <Image
          src={HERO_IMAGE}
          alt="Calm white sand beach and turquoise water under bright sun"
          fill
          priority
          sizes="100vw"
          quality={75}
          className={styles.heroBackdropImage}
        />
      </div>
      <div className={styles.heroBackdropOverlay} aria-hidden />

      <a
        className={styles.heroBackdropCta}
        href={bookingUrl || DEFAULT_BOOKING_URL}
        target="_blank"
        rel="noopener noreferrer"
      >
        Schedule an Appointment
      </a>
      <div className={styles.heroBackdropContent}>
        <p className={styles.heroBackdropSerenity}>Serenitì</p>
        <p className={styles.heroBackdropTagline}>
          .....begin personalized mental health care
        </p>
      </div>
    </section>
  );
}
