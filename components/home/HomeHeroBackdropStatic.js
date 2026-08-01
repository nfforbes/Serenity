'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { useBookingUrl, DEFAULT_BOOKING_URL } from '../../hooks/useBookingUrl';
import styles from './home-static.module.css';

const IMAGES = [
  '/images/mental-health-slide-1.png',
  '/images/mental-health-slide-2.png',
  '/images/mental-health-slide-3.png',
];

/** Full-viewport opener — background photo carousel, Serenity wordmark + tagline. */
export default function HomeHeroBackdropStatic() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const { bookingUrl } = useBookingUrl();

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % IMAGES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section
      className={`${styles.heroBackdrop} home-snap-section`}
      aria-label="Serenity by LuKaria — mental health care for Jamaica"
    >
      <div className={styles.heroBackdropImgHolder}>
        {IMAGES.map((src, idx) => (
          <Image
            key={src}
            src={src}
            alt={`Mental health care slide ${idx + 1}`}
            fill
            priority={idx === 0}
            sizes="100vw"
            quality={72}
            className={styles.heroBackdropImage}
            style={{ 
              opacity: currentIndex === idx ? 1 : 0,
              transition: 'opacity 1s ease-in-out',
              zIndex: currentIndex === idx ? 1 : 0
            }}
          />
        ))}
      </div>
      <div className={styles.heroBackdropOverlay} aria-hidden />
      
      <div className={styles.heroBackdropDots}>
        {IMAGES.map((_, idx) => (
          <button
            key={idx}
            className={`${styles.heroBackdropDot} ${currentIndex === idx ? styles.heroBackdropDotActive : ''}`}
            onClick={() => setCurrentIndex(idx)}
            aria-label={`Go to slide ${idx + 1}`}
          />
        ))}
      </div>

      <a
        className={styles.heroBackdropCta}
        href={bookingUrl || DEFAULT_BOOKING_URL}
        target="_blank"
        rel="noopener noreferrer"
      >
        Free consultation
      </a>
      <div className={styles.heroBackdropContent}>
        <p className={styles.heroBackdropSerenity}>Serenity</p>
        <p className={styles.heroBackdropTagline}>Mental health care for Jamaica</p>
      </div>
    </section>
  );
}
