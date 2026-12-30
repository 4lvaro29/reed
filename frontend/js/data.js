/**
 * Datos y configuración del sitio Reed Confecciones.
 *
 * - contactEmail: correo que recibe las solicitudes de cotización. También es la vía de respaldo
 *   cuando la API no responde.
 * - apiUrl: dirección base de la API de cotizaciones, sin barra final (ej: "https://api.ejemplo.cl").
 *   Si está vacía, las solicitudes se envían solo por correo.
 * - sizes: tallas disponibles por sector (se usan en el formulario de cotización).
 * - products: productos de muestra del catálogo. Las imágenes viven en assets/img/products/.
 *   Cada producto tiene "slug": define la URL de su página (/productos/<slug>/). Después de
 *   agregar o editar productos, ejecuta `node scripts/build-seo.js` para regenerar las páginas SEO.
 */
window.SITE = {
  contactEmail: "rodolfourbina.or@gmail.com",
  apiUrl: "",
  sizes: {
    Colegios: ["4", "6", "8", "10", "12", "14", "16", "S", "M", "L", "XL", "XXL"],
    Empresas: ["S", "M", "L", "XL", "XXL"],
  },
  products: [
    {
      id: "s1",
      slug: "insignia-bordada-institucional",
      name: "Insignia bordada institucional",
      sector: "Colegios",
      cat: "Insignias",
      desc: "Insignia institucional con el escudo de tu institución, fabricada a medida en bordado o metal esmaltado. Ideal para chaquetas, chalecos, delantales y uniformes.",
      img: "assets/img/products/insignia-bordada.webp",
    },
    {
      id: "s2",
      slug: "corbata-escolar",
      name: "Corbata escolar",
      sector: "Colegios",
      cat: "Corbatas",
      desc: "Corbata institucional a medida: se confecciona con los colores, líneas y siglas de tu institución. Disponible en versión con cierre elástico para uso escolar.",
      img: "assets/img/products/corbata-escolar.webp",
    },
    {
      id: "s3",
      slug: "polera-pique-con-bordado",
      name: "Polera piqué con bordado",
      sector: "Colegios",
      cat: "Poleras",
      desc: "Polera de piqué para uso diario, con escudo o logo bordado en el pecho. Colores y tallas a elección, desde niños hasta adultos.",
      img: "assets/img/products/polera-pique.webp",
    },
    {
      id: "s4",
      slug: "poleron-de-colegio",
      name: "Polerón de colegio - 4tos medio",
      sector: "Colegios",
      cat: "Polerones",
      desc: "Polerón con capucha y bolsillo canguro, en combinaciones de colores a elección. Nombre o logo bordado al frente y diseño bordado o estampado en la espalda, ideal para generaciones y promociones.",
      img: "assets/img/products/poleron-colegio.webp",
    },
    {
      id: "s5",
      slug: "buzo-deportivo-escolar",
      name: "Buzo deportivo escolar",
      sector: "Colegios",
      cat: "Buzos",
      desc: "Buzo deportivo de dos piezas para educación física y selecciones. Colores, franjas y escudo según el diseño de tu institución.",
      img: "assets/img/products/buzo-escolar.webp",
    },
    {
      id: "s6",
      slug: "boina-escolar",
      name: "Boina escolar",
      sector: "Colegios",
      cat: "Boinas",
      desc: "Boina de paño con insignia bordada o aplicada. Se confecciona en los colores de tu institución y en distintas tallas.",
      img: "assets/img/products/boina-escolar.webp",
    },
    {
      id: "s7",
      slug: "jockey-institucional",
      name: "Jockey institucional",
      sector: "Colegios",
      cat: "Jockey",
      desc: "Jockey ajustable con logo bordado al frente. Se puede combinar colores y sumar bordado lateral o trasero.",
      img: "assets/img/products/jockey-colegio.webp",
    },
    {
      id: "s8",
      slug: "cotona-y-delantal-escolar",
      name: "Cotona y delantal escolar",
      sector: "Colegios",
      cat: "Delantales y cotonas",
      desc: "Cotona y delantal escolar en tela de fácil lavado. Bordado de logo y nombre opcional, en varias tallas y colores.",
      img: "assets/img/products/cotona-delantal.webp",
    },
    {
      id: "s10",
      slug: "estandarte-institucional",
      name: "Estandarte institucional",
      sector: "Colegios",
      cat: "Estandartes",
      desc: "Estandarte institucional de terciopelo con escudo bordado o aplicado, letras y flecos dorados. Se fabrica a medida, con mástil y accesorios para actos y desfiles.",
      img: "assets/img/products/estandarte.webp",
    },
    {
      id: "s11",
      slug: "banderola-personalizada",
      name: "Banderola personalizada",
      sector: "Colegios",
      cat: "Banderolas",
      desc: "Banderola personalizada con el nombre y el escudo de tu institución, en bordado o impresión. Se hace a medida para actos, ceremonias y eventos.",
      img: "assets/img/products/banderola.webp",
    },
    {
      id: "s12",
      slug: "medalla-conmemorativa",
      name: "Medalla conmemorativa",
      sector: "Colegios",
      cat: "Medallas",
      desc: "Medalla conmemorativa con cinta y grabado personalizado. Ideal para premiar logros, graduaciones y torneos.",
      img: "assets/img/products/medalla.webp",
    },
    {
      id: "s13",
      slug: "trofeo-de-reconocimiento",
      name: "Trofeo de reconocimiento",
      sector: "Empresas",
      cat: "Artículos de premiación",
      desc: "Trofeo de reconocimiento con base y placa grabada. Se personaliza con el nombre del premio, la empresa y el año, para eventos corporativos.",
      img: "assets/img/products/trofeo.webp",
    },
    {
      id: "s14",
      slug: "placa-de-reconocimiento",
      name: "Placa de reconocimiento",
      sector: "Empresas",
      cat: "Artículos de premiación",
      desc: "Placa de reconocimiento en acrílico o madera, con grabado láser y logo de la empresa. Para homenajes, aniversarios y reconocimientos al personal.",
      img: "assets/img/products/placa-reconocimiento.webp",
    },
    {
      id: "s15",
      slug: "polera-corporativa",
      name: "Polera corporativa",
      sector: "Empresas",
      cat: "Poleras",
      desc: "Polera para equipos de trabajo con logo bordado o estampado. Colores y tallas a elección, para uniformes, ferias y eventos.",
      img: "assets/img/products/polera-corporativa.webp",
    },
    {
      id: "s16",
      slug: "jockey-corporativo",
      name: "Jockey corporativo",
      sector: "Empresas",
      cat: "Jockey",
      desc: "Jockey con logo bordado, ideal para uniformes de terreno, ferias y eventos de marca.",
      img: "assets/img/products/jockey-corporativo.webp",
    },
  ],
};
