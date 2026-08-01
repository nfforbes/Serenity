import { routeMetadata, buildPageMetadata } from '../../lib/public-seo';

export const metadata = buildPageMetadata(routeMetadata.mentalHealth);

export default function Layout({ children }) {
  return children;
}
