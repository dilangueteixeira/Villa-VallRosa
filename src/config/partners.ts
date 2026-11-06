export interface PartnerLogo {
  name: string;
  src: string;
  alt: string;
  width: number;
  height: number;
}

/**
 * Logótipos das parcerias oficiais do Villa Val Rosa Resort.
 * Ficheiros organizados dentro de public/parcerias/ com proporção preservada.
 */
export const partnerLogos: PartnerLogo[] = [
  {
    name: "Cuca Cerveja",
    src: "/parcerias/Logótipo Cuca Cerveja com Gaivota.png",
    alt: "Cuca Cerveja",
    width: 1536,
    height: 1024,
  },
  {
    name: "Red Bull",
    src: "/parcerias/R.png",
    alt: "Red Bull",
    width: 3840,
    height: 2160,
  },
  {
    name: "MenLand Construction",
    src: "/parcerias/Logótipo MenLand Construction.Lda.png",
    alt: "MenLand Construction Lda",
    width: 1774,
    height: 887,
  },
  {
    name: "MUZUCAME",
    src: "/parcerias/Logótipo MUZUCAME em cinzento.png",
    alt: "MUZUCAME Prestação de Serviço (SU), Lda",
    width: 1609,
    height: 977,
  },
  {
    name: "Marlene Fashion",
    src: "/parcerias/Logótipo MF Fashion Neon Circular.png",
    alt: "Marlene Fashion - Valorizamos a sua beleza",
    width: 1289,
    height: 1221,
  },
];
