export const navigation = [
  { key: 'home', path: '' },
  { key: 'story', path: '/about' },
  { key: 'adopt', path: '/adopt' },
  { key: 'join', path: '/get-involved' },
  { key: 'news', path: '/news' },
  { key: 'contact', path: '/contact' },
  { key: 'cats', path: '/cats' },
  { key: 'support', path: '/support' },
] as const;

export const staticPaths = [
  '', '/about', '/cats', '/adopt', '/get-involved',
  '/support', '/transparency', '/news', '/contact',
] as const;
