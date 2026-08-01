import { routeMetadata, buildPageMetadata } from '../../lib/public-seo';

export const metadata = buildPageMetadata(routeMetadata.suicidePrevention);

export default function Layout({ children }) {
  return children;
}
