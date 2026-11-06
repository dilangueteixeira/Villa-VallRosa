import type { NextConfig } from "next";
const config: NextConfig = {
  // Permite abrir o site em desenvolvimento a partir de outro dispositivo (telemovel na mesma rede, tuneis).
  // Sem isto, o Next bloqueia o JavaScript pedido por esses dispositivos: o menu nao abre e as imagens nao carregam.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*", "26.*.*.*", "*.local", "*.ngrok-free.app", "*.ngrok-free.dev", "*.ngrok.dev", "*.ngrok.io", "unstopped-ambush-freebie.ngrok-free.dev", "*.ngrok.app", "*.trycloudflare.com", "*.devtunnels.ms", "*.loca.lt"],
  async redirects() {
    return [{ source: "/", destination: "/pt", permanent: false }];
  },
};
export default config;
