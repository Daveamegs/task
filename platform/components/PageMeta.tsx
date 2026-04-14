import { useEffect } from "react";

interface PageMetaProps {
  title: string;
  description?: string;
  canonical?: string;
  noindex?: boolean;
}

const SITE_NAME = "OneUs Global Services";
const BASE_URL = "https://oneusglobal.com";

/**
 * Sets per-page <title>, <meta description>, <link canonical>, and robots directives.
 * Cleans up on unmount so the previous page's meta is restored.
 */
const PageMeta: React.FC<PageMetaProps> = ({ title, description, canonical, noindex }) => {
  useEffect(() => {
    const prevTitle = document.title;

    // Title
    document.title = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;

    // Description
    let metaDesc = document.querySelector('meta[name="description"]') as HTMLMetaElement | null;
    const prevDesc = metaDesc?.content || "";
    if (description) {
      if (!metaDesc) {
        metaDesc = document.createElement("meta");
        metaDesc.name = "description";
        document.head.appendChild(metaDesc);
      }
      metaDesc.content = description;
    }

    // Canonical
    let linkCanonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    const prevCanonical = linkCanonical?.href || "";
    if (canonical) {
      const fullUrl = canonical.startsWith("http") ? canonical : `${BASE_URL}${canonical}`;
      if (!linkCanonical) {
        linkCanonical = document.createElement("link");
        linkCanonical.rel = "canonical";
        document.head.appendChild(linkCanonical);
      }
      linkCanonical.href = fullUrl;
    }

    // Robots (noindex for auth/app pages)
    let metaRobots = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    const prevRobots = metaRobots?.content || "";
    if (noindex) {
      if (!metaRobots) {
        metaRobots = document.createElement("meta");
        metaRobots.name = "robots";
        document.head.appendChild(metaRobots);
      }
      metaRobots.content = "noindex, nofollow";
    } else if (metaRobots) {
      metaRobots.content = "index, follow";
    }

    return () => {
      document.title = prevTitle;
      if (metaDesc && prevDesc) metaDesc.content = prevDesc;
      if (linkCanonical && prevCanonical) linkCanonical.href = prevCanonical;
      if (metaRobots && prevRobots) metaRobots.content = prevRobots;
    };
  }, [title, description, canonical, noindex]);

  return null;
};

export default PageMeta;
