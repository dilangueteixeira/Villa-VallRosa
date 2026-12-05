import type { Locale } from "@/i18n/config";

type L = Record<Locale, string>;
// w e h: dimensões reais, usadas para mostrar a fotografia sem cortes.
export type Picture = {
  src: string;
  w: number;
  h: number;
  alt: L;
  caption?: L;
  tag?: L;
};

const pic = (
  src: string,
  w: number,
  h: number,
  pt: string,
  en: string,
  captionPt?: string,
  captionEn?: string,
  tagPt?: string,
  tagEn?: string
): Picture => ({
  src,
  w,
  h,
  alt: { pt, en },
  caption: captionPt && captionEn ? { pt: captionPt, en: captionEn } : undefined,
  tag: tagPt && tagEn ? { pt: tagPt, en: tagEn } : undefined,
});

// Fotografias reais da Piscina & Solário
export const poolPhotos: Picture[] = [
  pic(
    "/piscina/hero_inicial.jpeg",
    1600,
    1200,
    "Vista panorâmica da piscina com relvado, palmeiras e muro de pedra natural",
    "Panoramic view of the pool with lawn, palm trees and natural stone wall",
    "A ampla bacia de água doce ladeada por relvado verde e palmeiras tropicais.",
    "The expansive fresh water pool framed by manicured lawns and tropical palms.",
    "Panorâmica",
    "Panoramic"
  ),
  pic(
    "/piscina/piscina.jpg",
    1600,
    1923,
    "Perspetiva aberta da piscina e céu aberto",
    "Open perspective of the pool and wide sky",
    "Perspetiva da piscina sob a luz natural do dia.",
    "Daylight perspective over the pool.",
    "Perspetiva Aberta",
    "Open View"
  ),
  pic(
    "/piscina/piscina-6.jpg",
    1200,
    1600,
    "Piscina ao pôr do sol com palmeiras e muro de pedra iluminado",
    "Pool at sunset with palm trees and an illuminated stone wall",
    "Tons dourados e púrpura refletidos na água calma ao crepúsculo.",
    "Warm twilight hues reflecting across tranquil waters at sunset.",
    "Pôr do Sol",
    "Sunset Glow"
  ),
  pic(
    "/piscina/piscina-5.jpeg",
    1280,
    960,
    "Solário junto à piscina",
    "Solarium next to the pool",
    "Zona de descanso com espreguiçadeiras e sombra sob chapéus de palha.",
    "Lounge deck with shaded sun loungers under thatched umbrellas.",
    "Solário",
    "Solarium"
  ),
  pic(
    "/piscina/piscina-1.jpg",
    1200,
    1600,
    "Piscina com contorno curvo elegante, relvado e iluminação de parede",
    "Pool with elegant curved contour, lawn and sconce lighting",
    "O traçado orgânico da margem em harmonia com os passeios e o relvado.",
    "The gentle organic contour of the water edge set in natural flagstones.",
    "Contorno Curvo",
    "Curved Edge"
  ),
  pic(
    "/piscina/piscina-4.jpg",
    1200,
    1600,
    "Piscina com vista para a esplanada coberta, bar e mesas de convívio",
    "Pool looking towards the covered terrace, bar and social dining tables",
    "A esplanada coberta e o bar ao lado da piscina, ponto de encontro dos hóspedes.",
    "Covered terrace and open-air bar flanking the pool, perfect for gathering.",
    "Esplanada & Bar",
    "Terrace & Bar"
  ),
  pic(
    "/piscina/piscina-2.jpg",
    1200,
    1600,
    "Piscina ao entardecer com arandelas acesas e palmeiras",
    "Pool at dusk with warm wall sconces and silhouette palm trees",
    "Iluminação acolhedora que transforma o espaço num refúgio intimista à noite.",
    "Warm lighting transforming the pool area into an intimate evening retreat.",
    "Entardecer",
    "Twilight"
  ),
  pic(
    "/piscina/piscina-3.jpg",
    1200,
    1600,
    "Águas serenas da piscina ao fim do dia com o resort em pano de fundo",
    "Serene pool waters at dusk with the resort grounds in the background",
    "Reflexos das luzes noturnas na água ao fechar da tarde.",
    "Reflections of night lights glimmering across the evening pool.",
    "Serenidade",
    "Tranquility"
  ),
];

// Fotografias do Bar & Esplanada
export const barPhotos: Picture[] = [
  pic("/bar/drink1.jpeg", 900, 1600, "Dois drinks servidos junto à piscina", "Two drinks served beside the pool", "Drinks junto à piscina", "Drinks by the pool"),
  pic("/bar/drink2.jpeg", 1200, 1600, "Cocktail colorido servido no balcão do bar", "Colourful cocktail served at the bar counter", "No balcão", "At the bar"),
  pic("/bar/drink3.jpeg", 1010, 1600, "Dois cocktails com o pôr do sol ao fundo", "Two cocktails with the sunset in the background", "À luz do entardecer", "In the evening light"),
  pic("/bar/shots.jpeg", 900, 1600, "Tabuleiro com shots servidos no bar", "Tray of shots served at the bar", "Servidos para partilhar", "Served to share"),
  pic("/bar/bar-pordosol-2.jpeg", 960, 1280, "Drink na esplanada ao pôr do sol, com a piscina ao fundo", "Drink on the terrace at sunset, with the pool in the background", "Um brinde ao pôr do sol", "A toast to the sunset"),
  pic("/bar/mesa-pordosol.jpeg", 1200, 1600, "Mesas da esplanada junto à piscina ao pôr do sol", "Terrace tables by the pool at sunset", "A esplanada ao entardecer", "The terrace at dusk"),
];
// Fotografias dos Quartos
export const roomPhotos: Picture[] = [
  pic(
    "/quarto/quarto-1.jpg",
    960,
    1280,
    "Suíte privativa com cama de casal, iluminação azul de teto e mesas de cabeceira",
    "Private suite with double bed, ambient blue cove lighting and nightstands",
    "Cama de casal espaçosa, iluminação indireta relaxante e climatização silenciosa.",
    "Spacious double bed, soothing ambient illumination and quiet climate control.",
    "Suíte Privativa",
    "Private Suite"
  ),
  pic(
    "/quarto/quarto-2.jpg",
    960,
    1280,
    "Perspetiva da cama e detalhe do teto trabalhado com iluminação ambiente",
    "Perspective view of the bed and architectural ceiling detail with ambient light",
    "Ambiente intimista e acolhedor concebido para estadias de descanso profundo.",
    "An intimate, restful atmosphere created for complete quiet and restoration.",
    "Detalhe de Ambiente",
    "Ambiance Detail"
  ),
];

// Fotografias do Restaurante & Gastronomia
export const restaurantPhotos: Picture[] = [
  pic(
    "/pratos/prato-2.png",
    1448,
    1086,
    "Peixe grelhado inteiro na brasa com acompanhamentos tradicionais e três molhos",
    "Whole grilled fish with traditional sides, sweet potato, cassava and three sauces",
    "Peixe fresco grelhado no carvão, servido com banana, mandioca e molhos caseiros.",
    "Fresh grilled fish cooked over charcoal, served with cassava, plantain and sauces.",
    "Especialidade da Casa",
    "House Specialty"
  ),
  pic(
    "/pratos/prato-1.png",
    1086,
    1448,
    "Peixe grelhado com batatas ao vapor, legumes salteados e limão em travessa elegante",
    "Grilled fish with steamed potatoes, sautéed greens and lemon on fish platter",
    "Apresentação cuidada com legumes frescos, batatas e ervas aromáticas.",
    "Carefully plated fresh fish with garden vegetables and fragrant herbs.",
    "Peixe & Legumes",
    "Fish & Greens"
  ),
  pic(
    "/pratos/prato-4.png",
    1122,
    1402,
    "Sanduíche generosa com batata frita em rodelas à luz de velas",
    "Generous sandwich with round hand-cut crisps by candlelight",
    "Refeição ligeira e saborosa para saborear na esplanada ou no restaurante.",
    "Flavorful light meal to enjoy at your leisure on the dining terrace.",
    "Mesa de Jantar",
    "Dinner Table"
  ),
  pic(
    "/pratos/prato.jpg",
    736,
    981,
    "Mufete tradicional angolano com peixe grelhado, feijão de óleo de palma e acompanhamentos à mesa",
    "Traditional Angolan Mufete with grilled fish, palm-oil beans and fresh table sides",
    "O autêntico sabor angolano: peixe fresco com vinagrete e feijão de óleo de palma.",
    "Authentic Angolan cuisine: grilled fish dressed with vinaigrette and palm-oil beans.",
    "Tradição Angolana",
    "Angolan Heritage"
  ),
  pic(
    "/pratos/prato-5.png",
    1150,
    1368,
    "Prato executivo com carnes grelhadas, arroz branco, feijão preto, farofa e croquetes",
    "Platter with grilled meats, fluffy white rice, black beans, farofa and croquettes",
    "Combinação farta com carnes suculentas, feijão aromático e acompanhamentos ricos.",
    "Hearty platter featuring tender grilled meats, seasoned beans and savory sides.",
    "Prato Completo",
    "Complete Platter"
  ),
  pic(
    "/pratos/prato-3.png",
    941,
    1672,
    "Embalagem gourmet com seleção completa de grelhados, banana frita e guarnições",
    "Gourmet container with full selection of grilled meats, plantains and garnishes",
    "Refeição completa servida com toda a frescura e conveniência.",
    "Complete gourmet selection packaged with pristine care and freshness.",
    "Prato do Dia",
    "Daily Special"
  ),
  pic("/pratos/prato-6.jpeg", 828, 1472, "Prato apresentado na fotografia numerada 6", "Dish shown in numbered photograph 6"),
  pic("/pratos/prato-7.jpeg", 1200, 1600, "Prato apresentado na fotografia numerada 7", "Dish shown in numbered photograph 7"),
  pic("/pratos/prato-8.jpeg", 1200, 1600, "Prato apresentado na fotografia numerada 8", "Dish shown in numbered photograph 8"),
  pic("/pratos/prato-9.jpeg", 1077, 1280, "Prato apresentado na fotografia numerada 9", "Dish shown in numbered photograph 9"),
  pic("/pratos/prato-10.jpeg", 960, 1280, "Prato apresentado na fotografia numerada 10", "Dish shown in numbered photograph 10"),
  pic("/pratos/prato-11.jpeg", 1200, 1600, "Prato apresentado na fotografia numerada 11", "Dish shown in numbered photograph 11"),
  pic("/pratos/prato-13.jpeg", 828, 1472, "Prato apresentado na fotografia numerada 13", "Dish shown in numbered photograph 13"),
  pic("/pratos/prato-14.jpeg", 828, 617, "Prato apresentado na fotografia numerada 14", "Dish shown in numbered photograph 14"),
  pic("/pratos/IMG_5853.JPG.jpeg", 828, 1472, "Prato do restaurante fotografado para o menu", "Restaurant dish photographed for the menu"),
];
