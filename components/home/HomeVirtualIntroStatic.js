import Image from 'next/image';
import styles from './home-static.module.css';
import ymyl from './home-ymyl.module.css';

const PHOTO = '/images/WhatsApp Image 2026-06-14 at 11.58.55 AM.webp';

/**
 * Standalone viewport-height intro: “what is virtual supervised care in Jamaica” + lifestyle photo (server component).
 */
export default function HomeVirtualIntroStatic() {
  return (
    <section
      className={`${styles.virtualIntro} home-snap-section`}
      aria-labelledby="ymyl-main-heading"
    >
      <div className={styles.virtualIntroInner}>
        <div className={styles.virtualIntroCopy}>
          <h2 id="ymyl-main-heading" className={styles.virtualIntroH2}>
            What is physician-guided mental health care in Jamaica, delivered virtually?
          </h2>
          <p className={styles.virtualIntroLead}>
            Choosing{' '}
            <span className={ymyl.strong}>&ldquo;mental health support in Jamaica&rdquo;</span> is a serious
            health decision. Serenity by LuKaria exists so people across the island can access
            physician-guided care—not generic advice or unsupervised treatment. Dr. Kadria Fairclough
            evaluates your history, discusses risks and benefits, and builds a plan that reflects your
            goals, your medical profile, and what is appropriate in a telehealth setting. This guide
            explains, in plain language, how virtual mental health consultations work—from first contact
            to ongoing follow-up—and when to seek emergency help instead.
          </p>
        </div>
        <div className={styles.virtualIntroImageWrap}>
          <Image
            src={PHOTO}
            alt="Calm home setting illustrating private virtual mental health care in Jamaica"
            width={520}
            height={650}
            loading="lazy"
            decoding="async"
            sizes="(max-width: 767px) min(100vw, 520px), (max-width: 1100px) 42vw, 480px"
            quality={75}
            className={styles.virtualIntroImage}
          />
        </div>
      </div>
    </section>
  );
}
