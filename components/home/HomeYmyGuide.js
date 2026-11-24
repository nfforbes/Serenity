import Image from 'next/image';
import styles from './home-ymyl.module.css';

const CONSULT_IMAGE = '/images/Therapist_talking_to_patient_9f796a81.webp';

/**
 * Physician-led YMYL homepage copy (crawlable in initial HTML).
 */
export default function HomeYmyGuide() {
  return (
    <section
      className={`${styles.yguide} home-snap-section`}
      aria-label="In-depth guide: mental health care and virtual consultations in Jamaica"
    >
      <div className={styles.yguideInner}>
        <div className={styles.yguideSplit}>
          <div className={styles.yguideSplitFigure}>
            <Image
              src={CONSULT_IMAGE}
              alt="Doctor explaining medical information to a patient during a consultation"
              width={420}
              height={520}
              loading="lazy"
              decoding="async"
              sizes="(max-width: 767px) min(100vw, 420px), (max-width: 1100px) 38vw, 420px"
              quality={75}
              className={styles.yguideSplitImage}
            />
          </div>
          <div className={styles.yguideSplitText}>
            <h2 className={styles.yguideH2}>How personalized mental health care works</h2>
            <p>
              Mental health care starts with being heard. In a virtual consultation, your physician reviews your
              history, explores symptoms such as low mood, anxiety, sleep changes, or mood swings, and discusses
              options that may include education, lifestyle supports, therapy partnerships, and medication when
              clinically appropriate. Care for concerns related to{' '}
              <span className={styles.strong}>depression</span>,{' '}
              <span className={styles.strong}>anxiety</span>,{' '}
              <span className={styles.strong}>bipolar disorder</span>, and{' '}
              <span className={styles.strong}>schizophrenia</span> is individualized—there is no one-size plan.
              Follow-up matters so progress and safety can be monitored over time.
            </p>
          </div>
        </div>

      </div>
    </section>
  );
}
