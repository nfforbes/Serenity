import Image from 'next/image';
import styles from './home-ymyl.module.css';

const CONSULT_IMAGE = '/images/WhatsApp Image 2026-06-14 at 11.58.55 AM (1).webp';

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
            <h2 className={styles.yguideH2}>How physician-guided mental health care works</h2>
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

        <h2 className={styles.yguideH2}>Why medical oversight matters</h2>
        <p>
          Mental health challenges can be complex and sometimes urgent. Self-diagnosis from social media or
          unsupervised medication use can be risky. When choosing virtual care in Jamaica, look for clear
          physician leadership, informed consent, accessible practice information, and a plan for urgent
          concerns. At Serenity by LuKaria, care is physician-led, educational, and documented. If you are in
          immediate danger, call local emergency services (Jamaica: 119)—this website is not a crisis hotline.
        </p>

        <aside className={styles.disclaimer} aria-label="Medical disclaimer">
          <p className={styles.disclaimerTitle}>Medical disclaimer</p>
          <p>
            This website provides <span className={styles.strong}>general educational information only</span>. It is not a substitute
            for individualized medical advice, diagnosis, or treatment. Never disregard professional medical advice or delay seeking
            it because of something you read here. If you think you may have a medical emergency, call your local emergency services
            immediately.
          </p>
          <ul>
            <li>Medication, when used, requires a prescription and monitoring by a licensed clinician.</li>
            <li>Results vary; testimonials or examples do not predict your outcome.</li>
            <li>Topic pages (depression, anxiety, bipolar disorder, schizophrenia, suicide prevention) are educational, not diagnoses.</li>
            <li>
              Telehealth has limits: some findings require in-person examination, imaging, or labs at a facility near you when your
              doctor orders them.
            </li>
          </ul>
          <p>
            By using this site or booking a consultation, you agree to provide accurate health information and to participate
            honestly in shared decision-making with your physician.
          </p>
        </aside>
      </div>
    </section>
  );
}
