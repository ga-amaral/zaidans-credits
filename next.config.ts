import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'supabase.zaidanscredits.com',
      },
    ],
  },
  // Garantir que estamos no Node.js runtime
  experimental: {},
}

export default nextConfig
