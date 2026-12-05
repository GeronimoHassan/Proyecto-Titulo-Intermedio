import type { NextConfig } from "next";

const apiURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

// Host (sin puerto) de NEXT_PUBLIC_BASE_URL, p. ej. la IP de la PC en la red,
// para que `next dev` acepte las peticiones que llegan desde el celular.
const allowedDevOrigins: string[] = [];
if (process.env.NEXT_PUBLIC_BASE_URL) {
  try {
    allowedDevOrigins.push(new URL(process.env.NEXT_PUBLIC_BASE_URL).hostname);
  } catch {
    // URL mal formada: se ignora y se usa la configuración por defecto.
  }
}

const nextConfig: NextConfig = {
  allowedDevOrigins,
  // El celular del huésped solo le habla al puerto 3000; el servidor de Next
  // reenvía /portal-api/** al backend (sin CORS ni IPs del backend expuestas).
  async rewrites() {
    return [
      {
        source: '/portal-api/:path*',
        destination: `${apiURL}/api/portal/:path*`,
      },
    ];
  },
};

export default nextConfig;
