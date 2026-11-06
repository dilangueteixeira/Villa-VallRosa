// Dados do resort. null = ainda não fornecido (mostra "Por confirmar").
// Na Fase 3 passam para a tabela resort_settings, editável no painel.
export const site = {
  name: "Villa Val Rosa Resort",
  address: "Zona Industrial do Zango 2, Luanda, Angola",
  plusCode: "XC78+W8",
  lat: -9.03519, // derivadas do plus code; confirmar no mapa
  lng: 13.41581,
  phone: "+244936872009",
  phoneDisplay: "+244 936 872 009",
  whatsapp: "244936872009", // formato wa.me, sem "+"
  email: "resortvillavalrosa.vt@gmail.com",
  social: [
    { name: "Instagram", url: "https://www.instagram.com/villavalrosa" },
    { name: "TikTok", url: "https://www.tiktok.com/@villavalrosa" },
    { name: "Facebook", url: "https://www.facebook.com/resortvillavalrosa" },
  ],
};

export const navItems = [
  { key: "home", path: "" }, { key: "resort", path: "/resort" }, { key: "pool", path: "/piscina" },
  { key: "bar", path: "/bar" }, { key: "restaurant", path: "/restaurante" }, { key: "menuPage", path: "/cardapio" }, { key: "rooms", path: "/quartos" },
  { key: "contact", path: "/contactos" },
] as const;
