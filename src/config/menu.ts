import type { Locale } from "@/i18n/config";

type L = Record<Locale, string>;
export type MenuItem = { name: string; priceKz: number; note?: L };
export type MenuCategory = { slug: string; title: L; items: MenuItem[] };
export type MenuSection = { slug: "restaurante" | "bar"; categories: MenuCategory[] };

// Cardapio com os precos definitivos enviados pela gestao (kwanzas, sem centimos).
// Os nomes dos pratos e das bebidas ficam como na carta; as notas tem traducao em ingles.
// Na Fase 5 passa para a base de dados (tabela menu_items), editavel no painel.
const l = (pt: string, en: string): L => ({ pt, en });
const it = (name: string, priceKz: number, note?: L): MenuItem => ({ name, priceKz, note });
const cat = (slug: string, pt: string, en: string, items: MenuItem[]): MenuCategory => ({ slug, title: l(pt, en), items });

export const menuSections: MenuSection[] = [
  {
    slug: "restaurante",
    categories: [
      cat("entradas", "Entradas", "Starters", [
        it("Caldo de Marisco", 7000), it("Pica Pau", 7000), it("Tiras de Carne", 7000), it("Choco Panado", 7000),
        it("Peixe Molho Escabeche", 5000), it("Caldo de Peixe", 5000), it("Dobradinha", 4950), it("Frango a Passarinho", 4950),
        it("Chouri\u00e7o Caseiro", 4950), it("Sopa do Dia", 2500), it("Caldo Verde", 2500),
      ]),
      cat("peixe", "Menu Peixe", "Fish menu", [
        it("Choco grelhado à moda Villa ValRosa", 9970, l("Legumes salteados com batata, banana e vinagrete.", "Sautéed vegetables with potato, banana and vinaigrette.")),
        it("Mufete na brasa", 7980, l("Feijão de óleo palma, mandioca, banana e vinagrete. Opções de peixe: chopa / carapau / bacalhau.", "Palm-oil beans, cassava, banana and vinaigrette. Fish options: chopa, carapau or bacalhau.")),
        it("Posta de corvina grelhada", 7650, l("Quitutes da terra e legumes salteados.", "Local sides and sautéed vegetables.")),
        it("Filete de peixe", 6890, l("Arroz de feijão malandro", "Rice with malandro-style beans.")),
      ]),
      cat("carne", "Menu Carne", "Meat menu", [
        it("Grelhada mista 4 Pax", 25000, l("Entrecosto, Entremeadas, Febras, Frango, Vazia, Linguiça e chouriço com molho da casa. Arroz, Feijão preto com banana e batata frita.", "Pork ribs, pork belly, pork loin, chicken, beef flank, sausage and chouriço with house sauce. Rice, black beans with banana and fries.")),
        it("Picanha na brasa", 14600, l("Feijão preto, Batata frita, farofa, couve mineira e vinagrete.", "Black beans, fries, farofa, couve mineira and vinaigrette.")),
        it("Bife com molho de pimentos", 12000, l("Bife de lombo, Arroz, batata frita, molho de pimentos.", "Loin steak, rice, fries and pepper sauce.")),
        it("Espetada mista de carne", 12000, l("Carne de vitela, Carne de porco, batata frita, tomate e cebola.", "Veal, pork, fries, tomato and onion.")),
        it("Bife da vazia a moda villa valrosa", 9895, l("Arroz de açafrao, batata chips, ovo estrelado, bacon e queijo.", "Saffron rice, potato chips, fried egg, bacon and cheese.")),
        it("Bife de frango na chapa", 9000, l("Peito de frango, Arroz xau xau, batatas fritas e salada, molho de alho/ molho de cogumelos e natas.", "Chicken breast, fried rice, fries and salad, garlic sauce or creamy mushroom sauce.")),
        it("Frango churrasco", 8960, l("Arroz, batata frita, salada e molho vinagrete.", "Rice, fries, salad and vinaigrette sauce.")),
        it("Entrecosto na brasa", 8960, l("Arroz, feijão preto, batata frita, salada e molho vinagrete.", "Rice, black beans, fries, salad and vinaigrette sauce.")),
        it("Bitoque", 8000, l("Arroz branco, batata frita, salada e molho vinagrete.", "White rice, fries, salad and vinaigrette sauce.")),
        it("Entremeada na brasa", 8960, l("Arroz de feijao, batata frita salada", "Rice with beans, fries and salad.")),
        it("Peito alto", 7850),
        it("Massa com todos", 7500, l("Misto de carnes com todos", "Mixed meats with all accompaniments.")),
        it("Galinha de Muamba", 7500),
      ]),
      cat("pizzas", "Pizzas", "Pizzas", [
        it("Pizza de Carne Grande", 9000), it("Pizza de Frango Grande", 8000), it("Pizza de Carne M\u00e9dia", 7000), it("Pizza de Frango M\u00e9dia", 6000),
      ]),
      cat("pratos", "Pratos", "Dishes", [it("Prego no Prato", 7000), it("Bifana no Prato", 6500)]),
      cat("hamburgueres", "Hamb\u00fargueres", "Burgers", [it("Hamb\u00farguer de Carne", 4000), it("Hamb\u00farguer de Frango", 3000)]),
      cat("faitas", "Faitas", "Faitas", [it("Faita de Carne", 4000), it("Faita de Frango", 3500)]),
      cat("sobremesas", "Sobremesas", "Desserts", [it("Bolo de pudim", 2500), it("Bolo de chocolate", 2500)]),
    ],
  },
  {
    slug: "bar",
    categories: [
      cat("cervejas", "Cervejas em garrafa", "Bottled beer", [
        it("Heineken", 1500), it("Corona", 1500), it("Eka", 600), it("Cuca", 600), it("Nocal", 600), it("Doppel", 600),
      ]),
      cat("cervejas-lata", "Cervejas em lata", "Canned beer", [
        it("Cuca", 1000), it("Eka", 1000), it("Nocal", 1000), it("Heineken", 1000), it("Doppel", 1000),
      ]),
      cat("fino", "Fino", "Draught beer (fino)", [it("Cane\u00e7\u00e3o (caneca)", 1800), it("Tulipa", 800), it("Normal", 600), it("Lambreta", 400)]),
      cat("cidras", "Cidras em garrafa", "Bottled cider", [
        it("Savana", 1500), it("Hunters Gold", 1500), it("Booster Cidra", 750), it("Booster Morango", 750), it("Booster manga e laranja", 750),
      ]),
      cat("refrigerantes", "Refrigerantes em lata", "Canned soft drinks", [
        it("\u00c1gua T\u00f3nica", 1200), it("Ginger Ale", 1200), it("Sumol Laranja/Anan\u00e1s", 1000), it("Coca Cola", 1000), it("Sprite", 1000), it("Fanta", 1000),
      ]),
      cat("energetico", "Energ\u00e9tico", "Energy drink", [it("Speed", 1500)]),
      cat("aguas", "\u00c1guas", "Water", [it("\u00c1gua Grande", 1000), it("\u00c1gua Pequena", 400)]),
      cat("sumos", "Sumos", "Juices", [
        it("Maracuj\u00e1", 3000), it("Anan\u00e1s", 3000), it("Limonada", 3000), it("Compal", 2500), it("Nutry", 2500), it("Sumo Palinha", 500),
      ]),
      cat("whiskies", "Whiskies", "Whiskies", [
        it("Jameson Black (garrafa)", 55000), it("Jameson Black (dose)", 5000), it("Jameson (garrafa)", 35000), it("Jameson (dose)", 3000),
      ]),
      cat("tequila", "Tequila", "Tequila", [it("Tequila (garrafa)", 20000), it("Tequila (dose)", 2000)]),
      cat("gins", "Gins", "Gins", [
        it("Beefeater (garrafa)", 22000), it("Beefeater (dose)", 3000),
        it("Gordon (garrafa)", 18000), it("Gordon (dose)", 3000),
        it("Beevock (garrafa)", 16000), it("Beevock (dose)", 2000),
        it("Havelock (garrafa)", 16000), it("Havelock (dose)", 2000),
      ]),
      cat("licores", "Licores", "Liqueurs", [
        it("Martini Rosso", 20000), it("Martini (dose)", 2500), it("Amarula (garrafa)", 16000), it("Amarula (dose)", 2000),
      ]),
      cat("outras", "Outras bebidas", "Other drinks", [it("Gin Gordon original/Pink", 1500), it("Smirnoff Preta/Branca", 1500)]),
      cat("cocktails", "Cocktails", "Cocktails", [it("Gin T\u00f3nico", 4500), it("Caipirinha", 3000), it("Maracuj\u00e1", 3000)]),
      cat("vinhos", "Vinhos", "Wines", [
        it("Silk Space", 18000), it("Fazenda Velha", 12000), it("Valmont", 1500),
      ]),
      cat("vinho-barril", "Vinho barril", "House wine on tap", [it("Litro", 6000), it("Meio litro", 3000), it("Ta\u00e7a", 1500)]),
      cat("champanhe", "Champanhe", "Champagne", [it("Moscato", 22000), it("Dom Luciano", 18000), it("La\u00e7o Vermelho", 15000)]),
      cat("cafes", "Caf\u00e9s", "Coffee", [it("Caf\u00e9 Vita", 5000), it("Caf\u00e9 Cheirinho", 2000), it("Caff\u00e9 normal", 1200)]),
      cat("chas", "Ch\u00e1s", "Tea", [it("Ch\u00e1 carioca", 1000), it("Ch\u00e1 verde", 1000), it("Ch\u00e1 frutos vermelhos", 1000)]),
    ],
  },
];
