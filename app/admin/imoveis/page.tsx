"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Plus, Search, MapPin, Edit, Eye, Printer, X,
  Bed, Car, Ruler, Star, ArrowLeft, ChevronLeft, ChevronRight
} from "lucide-react";
import { DeletePropertyButton } from "@/components/admin/DeletePropertyButton";
import { CopySalesTextButton } from "@/components/admin/CopySalesTextButton";
import { toast, Toaster } from "react-hot-toast";
import { SafeImage } from "@/components/SafeImage";
import { getWatermarkedImage, isLandListing, parseFotos } from "@/lib/utils";

// ============================================================================
// INTERFACE
// ============================================================================
interface Property {
  id: string;
  titulo: string;
  preco: number;
  precoLocacao?: number;
  tipoValor?: string;
  cidade: string;
  bairro: string;
  status: string;
  destaque: boolean;
  fotos: string | null;
  quarto: number;
  suites: number;
  banheiro: number;
  garagem: number;
  area: number;
  areaTerreno?: number | null;
  tipo: string;
  finalidade: string;
  corretor: {
    name: string;
    creci: string | null;
  };
  vagasCobertas?: number;
  vagasDescobertas?: number;
  condicaoImovel?: string;
}

// ============================================================================
// HELPERS & CONSTANTS
// ============================================================================
const ITEMS_PER_PAGE = 20;

const formatMoney = (val: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500";
const viewClass = `text-teal-600 hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-900/30 rounded-lg transition ${focusRing}`;
const printClass = `text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-600 rounded-lg transition ${focusRing}`;
const thClass = "px-3 py-3 text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase";
const stickyShadow = "shadow-[-8px_0_8px_-8px_rgba(0,0,0,0.25)]";

// ============================================================================
// BLOCOS COMPARTILHADOS (linha da tabela e card mobile)
// ============================================================================
function Thumbnail({ property, className }: { property: Property; className: string }) {
  const cover = parseFotos(property.fotos)[0];

  return (
    <div className={`bg-gray-200 dark:bg-gray-700 rounded-lg overflow-hidden flex-shrink-0 border border-gray-200 dark:border-gray-600 relative ${className}`}>
      {cover ? (
        <SafeImage
          compact
          src={getWatermarkedImage(cover) ?? cover}
          alt={property.titulo}
          fill
          sizes="80px"
          className="object-cover"
        />
      ) : (
        <div className="h-full w-full flex items-center justify-center text-gray-400 text-[10px] font-bold uppercase text-center">
          Sem foto
        </div>
      )}
    </div>
  );
}

function Specs({ property }: { property: Property }) {
  const isLand = isLandListing(property);

  return (
    <div className="flex items-center gap-3 text-xs text-gray-600 dark:text-gray-400">
      {!isLand && (
        <>
          <span className="flex items-center gap-1" title="Quartos"><Bed size={14} className="text-blue-500" /> {property.quarto}</span>
          <span className="flex items-center gap-1" title="Vagas"><Car size={14} className="text-blue-500" /> {property.garagem}</span>
        </>
      )}
      <span className="flex items-center gap-1" title={isLand ? "Área do terreno" : "Área"}>
        <Ruler size={14} className="text-blue-500" /> {isLand ? property.areaTerreno || property.area : property.area}m²
      </span>
    </div>
  );
}

function PriceBlock({ property }: { property: Property }) {
  const isDual = (property.finalidade?.includes("Venda") && property.finalidade?.includes("Locação")) ||
    ((property.precoLocacao || 0) > 0 && property.preco > 0);

  // Determina se é locação pura (para definir cor Laranja) ou Venda (Azul)
  const isRentOnly = property.finalidade?.includes("Locação") && !isDual;

  if (isDual) {
    return (
      <div className="flex flex-col gap-1.5 whitespace-nowrap">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold text-blue-700 bg-blue-100 dark:bg-blue-900/50 dark:text-blue-200 px-2 py-0.5 rounded">VEN</span>
          <span className="text-sm font-bold text-blue-700 dark:text-blue-300">{formatMoney(property.preco)}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold text-orange-700 bg-orange-100 dark:bg-orange-900/50 dark:text-orange-200 px-2 py-0.5 rounded">LOC</span>
          <span className="text-sm font-bold text-orange-700 dark:text-orange-300">{formatMoney(property.precoLocacao || 0)}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="whitespace-nowrap">
      <div className={`text-base font-bold ${isRentOnly ? 'text-orange-600 dark:text-orange-400' : 'text-blue-700 dark:text-blue-400'}`}>
        {formatMoney(property.preco)}
      </div>
      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border inline-block mt-1
        ${isRentOnly
          ? 'text-orange-700 bg-orange-50 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800'
          : 'text-blue-700 bg-blue-50 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800'
        }
      `}>
        {property.finalidade}
      </span>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wide border inline-block
      ${status === 'DISPONIVEL' ? 'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800' : ''}
      ${status === 'PENDENTE' ? 'bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800' : ''}
      ${status === 'VENDIDO' ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800' : ''}
      ${status === 'RESERVADO' ? 'bg-gray-50 text-gray-700 border-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600' : ''}
    `}>
      {status}
    </span>
  );
}

// ============================================================================
// COMPONENTE DE LINHA (Memoizado) — telas md ou maiores
// ============================================================================
const PropertyRow = React.memo(({ property }: { property: Property }) => (
  <tr className={`
    transition-colors group border-b border-gray-100 dark:border-gray-700
    ${property.destaque ? 'bg-yellow-50/50 dark:bg-yellow-900/10' : 'bg-white dark:bg-gray-800'}
    hover:bg-gray-50 dark:hover:bg-gray-700
  `}>
    {/* Coluna 1: Foto e Detalhes (largura fixa para o título truncar) */}
    <td className="px-3 py-3 align-middle">
      <div className="flex items-center gap-3">
        <Thumbnail property={property} className="h-14 w-14" />
        <div className="w-52 lg:w-56 xl:w-64 2xl:w-72 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            {property.destaque && <Star size={14} className="fill-yellow-400 text-yellow-400 flex-shrink-0" />}
            <p className="font-bold text-gray-800 dark:text-gray-100 truncate text-sm group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" title={property.titulo}>
              {property.titulo}
            </p>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 mb-1">
            <MapPin size={12} className="flex-shrink-0" />
            <span className="truncate">{property.bairro}, {property.cidade}</span>
          </p>
          <p className="xl:hidden text-[11px] text-gray-500 dark:text-gray-400 truncate mb-1">
            Corretor: {property.corretor?.name || "N/A"}
          </p>
          <Specs property={property} />
        </div>
      </div>
    </td>

    {/* Coluna 2: Preço (Ajuste de cores: Venda=Azul, Locação=Laranja) */}
    <td className="px-3 py-3 align-middle">
      <PriceBlock property={property} />
    </td>

    {/* Coluna 3: Status */}
    <td className="px-3 py-3 align-middle">
      <StatusBadge status={property.status} />
    </td>

    {/* Coluna 4: Corretor (a partir de xl) */}
    <td className="hidden xl:table-cell px-3 py-3 align-middle text-sm text-gray-600 dark:text-gray-400">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 flex-shrink-0 rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-300 flex items-center justify-center text-xs font-bold border border-blue-200 dark:border-blue-800">
          {property.corretor?.name?.charAt(0) || "?"}
        </div>
        <span className="truncate max-w-[120px] font-medium dark:text-gray-300" title={property.corretor?.name}>
          {property.corretor?.name || "N/A"}
        </span>
      </div>
    </td>

    {/* Coluna 5: Ações — fixa à direita, com fundo opaco */}
    <td className={`sticky right-0 px-3 py-3 align-middle text-right ${stickyShadow}
      ${property.destaque ? 'bg-[#fefdf3] dark:bg-[#272b33]' : 'bg-white dark:bg-gray-800'} group-hover:bg-gray-50 dark:group-hover:bg-gray-700
    `}>
      <div className="flex items-center justify-end gap-1">
        {/* Botão de Visualizar */}
        <Link href={`/imoveis/${property.id}`} target="_blank" className={`p-2.5 ${viewClass}`} title="Ver página pública">
          <Eye size={18} />
        </Link>

        <CopySalesTextButton property={property} />

        <Link href={`/imoveis/${property.id}/print`} target="_blank" className={`p-2.5 ${printClass}`} title="Imprimir">
          <Printer size={18} />
        </Link>

        <Link
          href={`/admin/imoveis/editar/${property.id}`}
          className={`p-2.5 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/30 rounded-lg transition ${focusRing}`}
          title="Editar"
        >
          <Edit size={18} />
        </Link>

        <DeletePropertyButton id={property.id} />
      </div>
    </td>
  </tr>
));
PropertyRow.displayName = "PropertyRow";

// ============================================================================
// CARD MOBILE (Memoizado) — abaixo de md
// ============================================================================
const PropertyMobileCard = React.memo(({ property }: { property: Property }) => (
  <li className={`p-3 flex flex-col gap-3 ${property.destaque ? 'bg-yellow-50/50 dark:bg-yellow-900/10' : ''}`}>
    <div className="flex gap-3">
      <Thumbnail property={property} className="h-20 w-20" />
      <div className="min-w-0 flex-1">
        <p className="font-bold text-sm text-gray-800 dark:text-gray-100 line-clamp-2 break-words">
          {property.destaque && <Star size={14} className="inline mr-1 -mt-0.5 fill-yellow-400 text-yellow-400" />}
          {property.titulo}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{property.bairro}, {property.cidade}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400 truncate mb-1">Corretor: {property.corretor?.name || "N/A"}</p>
        <Specs property={property} />
      </div>
    </div>

    <div className="flex items-center justify-between gap-2 flex-wrap">
      <PriceBlock property={property} />
      <StatusBadge status={property.status} />
    </div>

    <Link
      href={`/admin/imoveis/editar/${property.id}`}
      className={`min-h-[44px] flex items-center justify-center gap-2 rounded-lg bg-blue-900 dark:bg-blue-700 text-white font-bold text-sm hover:bg-blue-800 dark:hover:bg-blue-600 transition focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-800 ${focusRing}`}
    >
      <Edit size={18} /> Editar
    </Link>

    {/* Demais ações: alvo de toque de 44px também nos botões reaproveitados */}
    <div className="grid grid-cols-4 gap-2 [&>*]:h-11 [&>*]:flex [&>*]:items-center [&>*]:justify-center [&>*]:border [&>*]:border-gray-200 dark:[&>*]:border-gray-600">
      <Link href={`/imoveis/${property.id}`} target="_blank" className={viewClass} aria-label="Ver página pública">
        <Eye size={18} />
      </Link>
      <CopySalesTextButton property={property} />
      <Link href={`/imoveis/${property.id}/print`} target="_blank" className={printClass} aria-label="Imprimir">
        <Printer size={18} />
      </Link>
      <DeletePropertyButton id={property.id} />
    </div>
  </li>
));
PropertyMobileCard.displayName = "PropertyMobileCard";

// ============================================================================
// COMPONENTE PRINCIPAL
// ============================================================================
export default function AdminPropertiesPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("TODOS");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Estado para paginação
  const [currentPage, setCurrentPage] = useState(1);

  // Debounce Effect
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setCurrentPage(1); // Reseta para página 1 ao buscar
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Resetar página ao mudar filtro de status
  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter]);

  useEffect(() => {
    fetchProperties();
  }, []);

  const fetchProperties = async () => {
    try {
      // ✅ ATUALIZAÇÃO: Removido parâmetro ?admin=true
      // A API agora filtra automaticamente com base na sessão do usuário
      const res = await fetch("/api/properties?dashboard=true");

      if (res.ok) {
        const data = await res.json();
        setProperties(data);
      } else {
        toast.error("Erro ao carregar imóveis.");
      }
    } catch (error) {
      toast.error("Erro de conexão.");
    } finally {
      setLoading(false);
    }
  };

  // Filtragem
  const filteredProperties = useMemo(() => {
    return properties.filter(property => {
      const matchesSearch =
        property.titulo.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        property.cidade.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        property.bairro.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        property.corretor?.name?.toLowerCase().includes(debouncedSearch.toLowerCase());

      if (statusFilter === "DESTAQUE") {
        return matchesSearch && property.destaque;
      }

      const matchesStatus = statusFilter === "TODOS" || property.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [properties, debouncedSearch, statusFilter]);

  // Paginação Lógica
  const paginatedProperties = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredProperties.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredProperties, currentPage]);

  const totalPages = Math.ceil(filteredProperties.length / ITEMS_PER_PAGE);

  // Loading Skeleton
  if (loading) return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 px-3 py-4">
      <div className="max-w-7xl mx-auto space-y-4">
        <div className="h-20 bg-gray-200 dark:bg-gray-800 rounded-lg animate-pulse" />
        <div className="h-12 bg-gray-200 dark:bg-gray-800 rounded-lg animate-pulse w-full max-w-md" />
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-24 bg-gray-200 dark:bg-gray-800 rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 px-3 py-4">
      <Toaster position="top-right" />
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-center mb-4 gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-white">Gerenciar Imóveis</h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm">Visão geral do portfólio.</p>
          </div>
          <div className="flex gap-3">
            <Link href="/admin" className="min-h-[44px] px-4 py-2 border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg flex items-center gap-2 font-medium transition">
              <ArrowLeft size={18} /> Voltar
            </Link>
            <Link href="/admin/imoveis/novo" className="min-h-[44px] bg-blue-900 dark:bg-blue-700 text-white px-4 py-2 rounded-lg hover:bg-blue-800 dark:hover:bg-blue-600 transition flex items-center gap-2 font-bold shadow-sm">
              <Plus size={20} /> Novo Imóvel
            </Link>
          </div>
        </div>

        {/* Filtros */}
        <div className="bg-white dark:bg-gray-800 p-3 md:p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 mb-4 flex flex-col lg:flex-row gap-4 justify-between">
          <div className="relative w-full lg:max-w-md">
            <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Buscar por título, cidade, bairro ou corretor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 w-full min-h-[44px] p-2.5 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-lg text-sm dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all placeholder-gray-400"
            />
            {searchTerm && (
              <button onClick={() => setSearchTerm("")} aria-label="Limpar busca" className="absolute right-0 top-0 h-11 w-11 flex items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                <X size={16} />
              </button>
            )}
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {["TODOS", "DISPONIVEL", "VENDIDO", "PENDENTE", "DESTAQUE"].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`min-h-[44px] md:min-h-0 px-4 py-2 rounded-lg text-xs font-bold transition border flex items-center gap-1 whitespace-nowrap ${statusFilter === status
                  ? "bg-blue-900 text-white border-blue-900 dark:bg-blue-600 dark:border-blue-600"
                  : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50 dark:bg-gray-800 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                  }`}
              >
                {status === "DESTAQUE" && <Star size={12} className="fill-current" />}
                {status === "TODOS" ? "Todos" : status.charAt(0) + status.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Lista */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden flex flex-col min-h-[500px]">
          {filteredProperties.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-400 dark:text-gray-500 p-16">
              <Search size={32} className="opacity-40 mb-2" />
              <p>Nenhum imóvel encontrado.</p>
            </div>
          ) : (
            <>
              <div className="px-3 py-3 border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider flex justify-between items-center">
                <span>Total: {filteredProperties.length} imóveis</span>
                <span>Página {currentPage} de {totalPages}</span>
              </div>

              {/* Cards no celular */}
              <ul className="md:hidden flex-1 divide-y divide-gray-100 dark:divide-gray-700">
                {paginatedProperties.map((property) => (
                  <PropertyMobileCard key={property.id} property={property} />
                ))}
              </ul>

              {/* Tabela em telas maiores */}
              <div className="hidden md:block overflow-x-auto flex-1">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-gray-50 dark:bg-gray-700 border-b border-gray-100 dark:border-gray-600">
                    <tr>
                      <th className={`w-full ${thClass}`}>Imóvel</th>
                      <th className={thClass}>Valor</th>
                      <th className={thClass}>Status</th>
                      <th className={`hidden xl:table-cell ${thClass}`}>Corretor</th>
                      <th className={`sticky right-0 bg-gray-50 dark:bg-gray-700 text-right ${stickyShadow} ${thClass}`}>Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                    {paginatedProperties.map((property) => (
                      <PropertyRow key={property.id} property={property} />
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Controles de Paginação */}
              {totalPages > 1 && (
                <div className="p-4 border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 flex justify-center items-center gap-4">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    aria-label="Página anterior"
                    className="h-11 w-11 flex items-center justify-center rounded-lg bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-600 transition"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
                    Página {currentPage} de {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    aria-label="Próxima página"
                    className="h-11 w-11 flex items-center justify-center rounded-lg bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-600 transition"
                  >
                    <ChevronRight size={20} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
