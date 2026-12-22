/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    optimizePackageImports: ['@phosphor-icons/react', 'recharts', 'date-fns'],
  },
};

export default nextConfig;
