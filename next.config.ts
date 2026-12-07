import type { NextConfig } from "next";
const config: NextConfig = {
  experimental: {
    agentUpgrade: "security",
  },
  // Permite abrir o site em desenvolvimento a partir de outro dispositivo (telemovel na mesma rede, tuneis).
  // Sem isto, o Next bloqueia o JavaScript pedido por esses dispositivos: o menu nao abre e as imagens nao carregam.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*", "26.*.*.*", "*.local", "*.ngrok-free.app", "*.ngrok-free.dev", "*.ngrok.dev", "*.ngrok.io", "unstopped-ambush-freebie.ngrok-free.dev", "*.ngrok.app", "*.trycloudflare.com", "*.devtunnels.ms", "*.loca.lt"],
  async redirects() {
    return [{ source: "/", destination: "/pt", permanent: false }];
  },
  async headers() {
    const securityHeaders = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
      { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
      { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
      ...(process.env.NODE_ENV === "production" ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] : []),
    ];
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};
export default config;
