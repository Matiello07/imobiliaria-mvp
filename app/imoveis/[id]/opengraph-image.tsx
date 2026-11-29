import { ImageResponse } from 'next/og';
import { prisma } from '@/lib/prisma';
import { parseFotos } from '@/lib/utils';

export const alt = 'Detalhes do Imóvel - Matiello Imóveis';
// 800x420: o PNG em 1200x630 passava de 900 KB e o WhatsApp descarta prévias pesadas
export const size = { width: 800, height: 420 };
export const contentType = 'image/png';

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
    // Sem foto, fica só a cor de fundo. f_jpg (e não f_auto): o gerador de OG não lê WebP/AVIF/HEIC.
    const bgImage = parseFotos(property.fotos)[0]?.replace('/upload/', '/upload/c_limit,w_1200,f_jpg,q_auto/');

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
                    padding: '28px 40px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    color: 'white',
                    position: 'relative', // Z-index implícito maior que o overlay
                    zIndex: 10
                }}>

                    {/* Badge de Finalidade */}
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        backgroundColor: isLocacao ? '#ea580c' : '#1d4ed8', // Laranja para locação, Azul para venda
                        padding: '6px 12px',
                        borderRadius: '50px',
                        fontSize: 16,
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        alignSelf: 'flex-start', // o gerador não entende `fit-content`
                        marginBottom: '4px'
                    }}>
                        {property.finalidade}
                    </div>

                    {/* Título do Imóvel */}
                    <div style={{
                        fontSize: 34,
                        fontWeight: 800,
                        lineHeight: 1.1,
                        textShadow: '0 2px 4px rgba(0,0,0,0.5)',
                        maxWidth: '90%'
                    }}>
                        {property.titulo}
                    </div>

                    {/* Localização */}
                    <div style={{ fontSize: 20, opacity: 0.9, display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="#eaca42" stroke="none">
                            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                            <circle cx="12" cy="10" r="3" fill="white"></circle>
                        </svg>
                        {property.bairro}, {property.cidade}
                    </div>

                    {/* Preço em Destaque */}
                    <div style={{
                        display: 'flex', // o gerador exige flex quando há mais de um filho
                        alignItems: 'baseline',
                        fontSize: 44,
                        fontWeight: 900,
                        color: '#eaca42', // Cor dourada
                        marginTop: '6px',
                        textShadow: '0 2px 10px rgba(0,0,0,0.5)'
                    }}>
                        {precoFormatado}
                        {isLocacao && <span style={{ fontSize: 22, color: 'white', marginLeft: '10px' }}>/mês</span>}
                    </div>
                </div>

                {/* Marca da Imobiliária no canto superior direito */}
                <div style={{ position: 'absolute', top: 28, right: 28, display: 'flex', alignItems: 'center', gap: '10px', zIndex: 20 }}>
                    <div style={{ fontSize: 18, fontWeight: 700, color: 'white', textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}>Matiello Imóveis</div>
                </div>

            </div>
        ),
        { ...size }
    );
}