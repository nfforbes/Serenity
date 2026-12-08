import BookingLink from '../BookingLink';
import { getSiteBranding } from '../../lib/site-branding';
import styles from './home-static.module.css';

/** Server component — ships in RSC payload for faster LCP */
export default async function HomeHeroStatic() {
  let tagline = '.....begin personalized mental health care';
  try {
    const branding = await getSiteBranding();
    if (branding?.tagline) tagline = branding.tagline;
  } catch {
    /* keep default */
  }

  return (
    <section className={`${styles.hero} home-snap-section`}>
      <div className={styles.heroCopy}>
        <h1 className={styles.heroH1}>
          Personalized mental health care, delivered virtually.
        </h1>
        <p className={styles.heroLead}>
          Compassionate support for depression, anxiety, bipolar disorder, schizophrenia,
          and suicide prevention resources—with confidential virtual consultations across
          Jamaica. Structured care on your terms.
        </p>
        <BookingLink className={styles.heroCta}>Start Your Serenitì Journey</BookingLink>
        <span className={styles.heroCaption}>Book consult</span>
        <p className={styles.heroTag}>{tagline}</p>
      </div>
    </section>
  );
}
