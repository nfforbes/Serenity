import Image from 'next/image';
import BookingLink from '../BookingLink';
import { getSiteBranding } from '../../lib/site-branding';
import styles from './home-static.module.css';

const PORTRAIT = '/images/Kadria business.webp';

/** Server component — ships in RSC payload for faster LCP */
export default async function HomeHeroStatic() {
  let tagline = 'Find clarity and support with Serenity by LuKaria';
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
          Physician-guided mental health care, delivered virtually.
        </h1>
        <p className={styles.heroLead}>
          Compassionate support for depression, anxiety, bipolar disorder, schizophrenia,
          and suicide prevention resources—with confidential virtual consultations across
          Jamaica. Structured care on your terms.
        </p>
        <BookingLink className={styles.heroCta}>Start Your Serenity Journey</BookingLink>
        <span className={styles.heroCaption}>Free no obligation consultation</span>
        <p className={styles.heroTag}>{tagline}</p>
      </div>
      <div className={styles.heroImageWrap}>
        <Image
          src={PORTRAIT}
          alt="Dr. Kadria Fairclough, physician for mental health care in Jamaica"
          width={400}
          height={400}
          loading="lazy"
          decoding="async"
          sizes="(max-width: 900px) min(100vw, 400px), 400px"
          quality={80}
          className={styles.heroImage}
        />
      </div>
    </section>
  );
}
