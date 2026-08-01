import { routeMetadata, buildPageMetadata } from '../../lib/public-seo';

export const metadata = buildPageMetadata(routeMetadata.bipolarDisorder);

export default function Layout({ children }) {
  return children;
}
