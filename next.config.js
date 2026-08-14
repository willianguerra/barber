/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Só os hosts que o produto realmente usa: uploads (Cloudinary) e a foto de
    // perfil de quem entra com o Google. Imagens de exemplo ficam em /public.
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        pathname: '/**'
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
        pathname: '/**'
      }
    ]
  }
};

module.exports = nextConfig;
