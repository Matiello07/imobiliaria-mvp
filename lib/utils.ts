import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

// Função utilitária para combinar classes do Tailwind (necessária para componentes modernos)
export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

// `fotos` é gravado como texto separado por ";": descarta espaços e entradas vazias
export function parseFotos(fotos: string | null | undefined): string[] {
    return (fotos ?? "").split(";").map((s) => s.trim()).filter(Boolean);
}

export function isLandType(tipo: string | null | undefined): boolean {
    return tipo?.includes("Terreno") ?? false;
}

// Anúncio que deve exibir área de terreno no lugar dos contadores residenciais
export function isLandListing(property: {
    tipo?: string | null;
    area: number;
    areaTerreno?: number | null;
}): boolean {
    return isLandType(property.tipo) || (property.area === 0 && (property.areaTerreno ?? 0) > 0);
}

// Base de cada uso. f_jpg nas prévias: o WhatsApp e o gerador de OG não leem WebP/AVIF/HEIC.
const BASE_TRANSFORMS = {
    800: "c_limit,w_800,f_auto,q_auto", // cards
    1600: "c_limit,w_1600,f_auto,q_auto", // galeria
    og: "c_fill,g_auto,w_1200,h_630,f_jpg,q_auto", // og:image da página (JPEG leve)
    ogCard: "c_fill,g_auto,w_600,h_315,f_jpg,q_auto", // fundo do cartão PNG da rota opengraph-image
} as const;

// Função de Marca D'água (Versão Corrigida: Proporcional)
export function getWatermarkedImage(url: string | null, preset: keyof typeof BASE_TRANSFORMS = 800) {
    if (!url) return null;
    if (!url.includes("cloudinary.com")) return url;

    // ID da sua logo no Cloudinary
    const logoId = "logo_e7vocq";

    // --- EXPLICAÇÃO DA TRANSFORMAÇÃO ---
    // l_{logoId}  -> Adiciona a camada da logo
    // w_0.5       -> Define a largura como 50% (0.5) da imagem base (Proporcional)
    // fl_relative -> Garante que o 'w' seja relativo ao tamanho da foto, não fixo
    // o_20        -> Opacidade 20% (bem discreta)
    // g_center    -> Centraliza a logo
    const watermark = `l_${logoId},w_0.5,fl_relative,o_20,g_center`;

    // Transformações encadeadas ("/"): primeiro reduz a foto base (c_limit nunca amplia)
    // e escolhe formato/qualidade (converte HEIC); depois aplica a logo sobre o resultado.
    const transformation = `${BASE_TRANSFORMS[preset]}/${watermark}`;

    // Injeta a transformação na URL do Cloudinary logo após "/upload/"
    return url.replace("/upload/", `/upload/${transformation}/`);
}