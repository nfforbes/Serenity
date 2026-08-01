import { routeMetadata, buildPageMetadata } from '../../lib/public-seo';

export const metadata = buildPageMetadata(routeMetadata.depression);

export default function Layout({ children }) {
  return children;
}
