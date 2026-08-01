import { routeMetadata, buildPageMetadata } from '../../lib/public-seo';

export const metadata = buildPageMetadata(routeMetadata.anxiety);

export default function Layout({ children }) {
  return children;
}
