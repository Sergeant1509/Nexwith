// Section URLs reuse these pages. Only distinct pages belong in the XML sitemap.
export const origin = 'https://nexwith.in';
const organization = { '@id': origin + '/#organization' };
const website = { '@id': origin + '/#website' };

const agency = {
  ...organization, '@type': 'Organization', name: 'Nexwith', url: origin + '/',
  logo: origin + '/nexwith-logo.png',
  email: 'contact@nexwith.in', telephone: '+916306799173',
  address: {
    '@type': 'PostalAddress', addressLocality: 'Lucknow',
    addressRegion: 'Uttar Pradesh', addressCountry: 'IN'
  },
  sameAs: ['https://www.instagram.com/nexwith/', 'https://www.linkedin.com/company/nexwith/']
};

const site = {
  ...website, '@type': 'WebSite', name: 'Nexwith', url: origin + '/', publisher: organization
};

const serviceNames = [
  'Website and web app development', 'Digital marketing and social media management',
  'Local SEO and Google Business Profile setup', 'WhatsApp and CRM automation'
];

const sections = {
  '/': [],
  '/products': [['/products', 'Products']],
  '/restaurant-management': [['/products', 'Products'], ['/restaurant-management', 'Restaurant OS']],
  '/careers': [['/careers', 'Careers']]
};

export function addSearchData(path, html) {
  const url = origin + path;
  if (!html.includes('<link rel="canonical" href="' + url + '">') || !Object.hasOwn(sections, path)) {
    throw new Error('Check canonical URL and breadcrumb trail for ' + path);
  }
  const name = html.match(/<title>(.+?)<\/title>/)[1].replaceAll('&amp;', '&');
  const page = {
    '@type': path === '/products' || path === '/careers' ? 'CollectionPage' : 'WebPage',
    '@id': url + '#page', url, name, inLanguage: 'en-IN', isPartOf: website, publisher: organization
  };
  const graph = [agency, site, page];
  if (path === '/') {
    page.about = organization;
    page.mainEntity = serviceNames.map(serviceType => ({
      '@type': 'Service', name: serviceType, serviceType, provider: organization,
      areaServed: { '@type': 'City', name: 'Lucknow' }
    }));
  } else {
    page.breadcrumb = { '@id': url + '#breadcrumbs' };
    graph.push({
      ...page.breadcrumb, '@type': 'BreadcrumbList',
      itemListElement: [['/', 'Nexwith'], ...sections[path]].map(([route, label], i) => ({
        '@type': 'ListItem', position: i + 1, name: label, item: origin + route
      }))
    });
  }
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c');
  return html.replace('</head>', '  <script type="application/ld+json">' + json + '</script>\n</head>');
}

export function sitemap(paths) {
  const rows = paths.map(path => '  <url><loc>' + origin + path + '</loc></url>');
  return ['<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...rows, '</urlset>', ''].join('\n');
}
