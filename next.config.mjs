/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ['cheerio'],
  async redirects() {
    // Installed copies of the old app open /attendance; the site is circulars-only now.
    return [{ source: '/attendance', destination: '/', permanent: true }];
  },
};

export default nextConfig;
