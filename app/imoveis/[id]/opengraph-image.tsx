import { ImageResponse } from 'next/og';
import { prisma } from '@/lib/prisma';
import { getWatermarkedImage, parseFotos } from '@/lib/utils';

export const alt = 'Detalhes do Imóvel - Matiello Imóveis';
// 600x315: com foto, o PNG em 800x420 chegava a 821 KB e o WhatsApp descarta prévias pesadas.
// A página só cai nesta rota quando não há foto do Cloudinary (og:image vira JPEG, ver page.tsx).
export const size = { width: 600, height: 315 };
export const contentType = 'image/png';

// Foto como data URL. Falha (404, timeout, não imagem) => null e o cartão sai sem foto,
// em vez de o gerador lançar erro e a rota responder vazio.
async function loadPhoto(url: string | undefined): Promise<string | null> {
    if (!url) return null;
    try {
        const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
        const type = res.headers.get('content-type') ?? '';
        if (!res.ok || !type.startsWith('image/')) return null;
        return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`;
    } catch {
        return null;
    }
}

// Função auxiliar para formatar moeda (BRL)
const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
        maximumFractionDigits: 0,
    }).format(value);
};

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
    // 1. Buscar dados do imóvel no banco
    const { id } = await params;
    const property = await prisma.property.findUnique({
        where: { id },
        select: {
            titulo: true,
            preco: true,
            cidade: true,
            bairro: true,
            fotos: true,
            finalidade: true
        }
    });

    // Fallback se o imóvel não existir (ou imagem global será usada)
    if (!property) {
        return new Response('Imóvel não encontrado', { status: 404 });
    }

    // 2. Processar a imagem principal
    // Sem foto (ou foto inacessível), fica só a cor de fundo.
    const bgImage = await loadPhoto(getWatermarkedImage(parseFotos(property.fotos)[0] ?? null, 'ogCard') ?? undefined);

    const isLocacao = property.finalidade === 'Locação';
    const precoFormatado = formatCurrency(Number(property.preco));

    return new ImageResponse(
        (
            // Container Principal (Usa a foto como background)
            <div
                style={{
                    height: '100%',
                    width: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-end', // Conteúdo no final (fundo)
                    backgroundColor: '#1e3a8a', // Cor de fundo caso a imagem falhe
                    fontFamily: 'sans-serif',
                    position: 'relative',
                }}
            >
                {/* Camada da Imagem de Fundo */}
                {bgImage && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={bgImage}
                        alt={property.titulo}
                        width={size.width}
                        height={size.height}
                        style={{
                            position: 'absolute',
                            top: 0, left: 0,
                            width: '100%', height: '100%',
                            objectFit: 'cover',
                        }}
                    />
                )}

                {/* Overlay Gradiente para garantir leitura do texto */}
                <div style={{
                    position: 'absolute',
                    top: 0, left: 0,
                    width: '100%', height: '100%',
                    background: 'linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.4) 50%, rgba(0,0,0,0.1) 100%)',
                }} />

                {/* Conteúdo de Texto (Fica sobre o gradiente) */}
                <div style={{
                    padding: '20px 28px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                    color: 'white',
                    position: 'relative', // Z-index implícito maior que o overlay
                    zIndex: 10
                }}>

                    {/* Badge de Finalidade */}
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        backgroundColor: isLocacao ? '#ea580c' : '#1d4ed8', // Laranja para locação, Azul para venda
                        padding: '4px 10px',
                        borderRadius: '50px',
                        fontSize: 12,
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        alignSelf: 'flex-start', // o gerador não entende `fit-content`
                        marginBottom: '4px'
                    }}>
                        {property.finalidade}
                    </div>

                    {/* Título do Imóvel */}
                    <div style={{
                        fontSize: 26,
                        fontWeight: 800,
                        lineHeight: 1.1,
                        textShadow: '0 2px 4px rgba(0,0,0,0.5)',
                        maxWidth: '90%'
                    }}>
                        {property.titulo}
                    </div>

                    {/* Localização */}
                    <div style={{ fontSize: 16, opacity: 0.9, display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="#eaca42" stroke="none">
                            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                            <circle cx="12" cy="10" r="3" fill="white"></circle>
                        </svg>
                        {property.bairro}, {property.cidade}
                    </div>

                    {/* Preço em Destaque */}
                    <div style={{
                        display: 'flex', // o gerador exige flex quando há mais de um filho
                        alignItems: 'baseline',
                        fontSize: 32,
                        fontWeight: 900,
                        color: '#eaca42', // Cor dourada
                        marginTop: '4px',
                        textShadow: '0 2px 10px rgba(0,0,0,0.5)'
                    }}>
                        {precoFormatado}
                        {isLocacao && <span style={{ fontSize: 16, color: 'white', marginLeft: '8px' }}>/mês</span>}
                    </div>
                </div>

                {/* Marca da Imobiliária no canto superior direito */}
                <div style={{ position: 'absolute', top: 20, right: 20, display: 'flex', alignItems: 'center', gap: '10px', zIndex: 20 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'white', textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}>Matiello Imóveis</div>
                </div>

            </div>
        ),
        { ...size }
    );
}