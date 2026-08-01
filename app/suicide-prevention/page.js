import MentalHealthTopicPage from '../../components/marketing/MentalHealthTopicPage';
import { MENTAL_HEALTH_TOPICS } from '../../lib/mental-health-pages';

export const dynamic = 'force-dynamic';

export default function Page() {
  return <MentalHealthTopicPage topic={MENTAL_HEALTH_TOPICS.suicidePrevention} />;
}
