/** @type {import('next').NextConfig} */
const nextConfig = {
  cacheComponents: false,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res' + '.cloudinary.com',
        pathname: '/obw6ciov/**',
      },
    ],
  },
};

export default nextConfig;
