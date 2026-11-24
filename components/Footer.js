'use client';

import Link from 'next/link';
import BookingLink from './BookingLink';
import { useSiteBranding } from '../hooks/useSiteBranding';
import { useFeatureFlags } from '../hooks/useFeatureFlags';
import { useTestimonialsPublic } from '../hooks/useTestimonialsPublic';
import styles from './footer.module.css';

export default function Footer() {
  const { phone, phoneTel, email, emailHref, address, footerBlurb } = useSiteBranding();
  const { isEnabled } = useFeatureFlags();
  const { enabled: testimonialsEnabled } = useTestimonialsPublic();

  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        {/* Brand Column */}
        <div className={styles.brandCol}>
          <div className={styles.brandWordmark}>
            <span className={styles.serenity}>Serenitì</span>
            <span className={styles.byLukaria}>by LuKaria</span>
          </div>
          {footerBlurb ? <p className={styles.brandDesc}>{footerBlurb}</p> : null}
          <div className={styles.contactInfo}>
            {phone && phoneTel ? (
              <a href={phoneTel} className={styles.contactItem}>
                <span>{phone}</span>
              </a>
            ) : null}
            {email && emailHref ? (
              <a href={emailHref} className={styles.contactItem}>
                <span>{email}</span>
              </a>
            ) : null}
            {address ? (
              <div className={styles.contactItem}>
                <span>{address}</span>
              </div>
            ) : null}
          </div>
        </div>

        {/* Serenitì Program Column */}
        <div className={styles.linkCol}>
          <h4 className={styles.colTitle}>The Program</h4>
          <nav className={styles.linkList}>
            <Link href="/mental-health" className={styles.footerLink}>
              Mental Health Care
            </Link>
            <Link href="/suicide-prevention" className={styles.footerLink}>
              Suicide Prevention
            </Link>
            <Link href="/faq" className={styles.footerLink}>
              Common Questions
            </Link>
            {testimonialsEnabled ? (
              <Link href="/testimonials" className={styles.footerLink}>
                Patient Stories
              </Link>
            ) : null}
            {isEnabled('blog') ? (
              <Link href="/blog" className={styles.footerLink}>
                Insights & Tips
              </Link>
            ) : null}
          </nav>
        </div>

        {/* Company Column */}
        <div className={styles.linkCol}>
          <h4 className={styles.colTitle}>Company</h4>
          <nav className={styles.linkList}>
            <Link href="/about" className={styles.footerLink}>
              Why Serenitì
            </Link>
            <Link href="/about/doctors" className={styles.footerLink}>
              Our Doctors
            </Link>
            <Link href="/contact" className={styles.footerLink}>
              Contact Us
            </Link>
            <Link href="/privacy-policy" className={styles.footerLink}>
              Privacy Policy
            </Link>
            <Link href="/terms" className={styles.footerLink}>
              Terms of Service
            </Link>
          </nav>
        </div>

        {/* Journey Column */}
        <div className={styles.linkCol}>
          <h4 className={styles.colTitle}>Your Journey</h4>
          <nav className={styles.linkList}>
            <Link href="/api/auth/login" className={styles.footerLink}>
              Sign In / Register
            </Link>
            <Link href="/dashboard" className={styles.footerLink}>
              My Portal
            </Link>
            <BookingLink className={styles.footerLink}>Schedule an Appointment</BookingLink>
          </nav>
        </div>
      </div>

      <div className={styles.bottomBar}>
        <div className={styles.maxWrap}>
          <span>© {new Date().getFullYear()} Serenitì by LuKaria. All rights reserved.</span>
        </div>
      </div>
    </footer>
  );
}
