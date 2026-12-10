import type { MetadataRoute } from 'next';

/** Customer storefronts are public; kitchens, order pages, logins and the API are not for search. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/s/*/kitchen', '/s/*/order/', '/api/', '/login', '/logout', '/signup'],
      },
    ],
  };
}
