"use client";

import { useState } from "react";
import { Upload, X, Image as ImageIcon, Loader2, GripHorizontal, ArrowLeft, ArrowRight } from "lucide-react";
import { toast } from "react-hot-toast";
import { getWatermarkedImage } from "@/lib/utils";

interface ImageUploadProps {
    value: string[]; // Lista de URLs atuais
    onChange: (value: string[]) => void; // Função para atualizar a lista
    onRemove: (value: string) => void;
}

// Limite por imagem do plano gratuito do Cloudinary
const MAX_FILE_MB = 10;
const ACCEPTED_TYPES = /^image\/(jpeg|png|webp|gif|avif|heic|heif)$/;
const HEIC_EXTENSION = /\.(heic|heif)$/i;

// Alguns navegadores não informam o tipo de arquivos HEIC/HEIF: vale a extensão
const isAcceptedType = (file: File) =>
    ACCEPTED_TYPES.test(file.type) || (!file.type && HEIC_EXTENSION.test(file.name));

const controlClass =
    "flex h-11 flex-1 items-center justify-center text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition disabled:opacity-30 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500";

export function ImageUpload({ value, onChange, onRemove }: ImageUploadProps) {
    const [isUploading, setIsUploading] = useState(false);
    const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

    // Busca das variáveis de ambiente
    const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const UPLOAD_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_PRESET;

    // --- FUNÇÃO DE UPLOAD MÚLTIPLO ---
    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const input = e.target;
        const files = Array.from(input.files ?? []);
        // Limpa o input para permitir selecionar os mesmos arquivos novamente
        input.value = "";
        if (files.length === 0) return;

        if (!CLOUD_NAME || !UPLOAD_PRESET) {
            toast.error("Erro de configuração: envio de fotos indisponível.");
            return;
        }

        const validFiles: File[] = [];
        for (const file of files) {
            if (!isAcceptedType(file)) {
                toast.error(`${file.name}: formato não aceito. Envie uma foto (JPG, PNG, WebP ou HEIC).`);
            } else if (file.size > MAX_FILE_MB * 1024 * 1024) {
                toast.error(`${file.name}: maior que ${MAX_FILE_MB} MB.`);
            } else {
                validFiles.push(file);
            }
        }
        if (validFiles.length === 0) return;

        setIsUploading(true);

        // Cria uma promessa de upload para cada arquivo selecionado
        const results = await Promise.all(
            validFiles.map(async (file) => {
                const formData = new FormData();
                formData.append("file", file);
                formData.append("upload_preset", UPLOAD_PRESET);

                try {
                    const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
                        method: "POST",
                        body: formData,
                    });
                    const data: { secure_url?: string } = await res.json();

                    if (res.ok && data.secure_url) return { name: file.name, url: data.secure_url };

                    console.error("Erro Cloudinary:", data);
                } catch (error) {
                    console.error("Erro ao enviar imagem:", error);
                }
                return { name: file.name, url: null };
            }),
        );

        const newUrls = results.flatMap((r) => (r.url ? [r.url] : []));
        const failed = results.filter((r) => !r.url).map((r) => r.name);

        // Atualiza a lista mantendo as anteriores + as novas
        if (newUrls.length > 0) onChange([...value, ...newUrls]);
        if (failed.length > 0) {
            toast.error(`Falha ao enviar: ${failed.join(", ")}. Tente novamente.`, { duration: 8000 });
        }
        setIsUploading(false);
    };

    // --- REORDENAÇÃO (setas no toque, Drag & Drop no mouse) ---
    const moveImage = (from: number, to: number) => {
        const updatedList = [...value];
        // Remove o item da posição original
        const [movedItem] = updatedList.splice(from, 1);
        // Insere na nova posição
        updatedList.splice(to, 0, movedItem);
        onChange(updatedList);
    };

    const handleDrop = (targetIndex: number) => {
        if (draggedIndex === null || draggedIndex === targetIndex) return;
        moveImage(draggedIndex, targetIndex);
        setDraggedIndex(null);
    };

    return (
        <div>
            {/* Lista de Imagens (controles sempre visíveis) */}
            <div className="mb-4 flex flex-wrap gap-3">
                {value.map((url, index) => (
                    <div
                        key={url}
                        draggable={!isUploading}
                        onDragStart={() => setDraggedIndex(index)}
                        onDragEnd={() => setDraggedIndex(null)}
                        onDragOver={(e) => e.preventDefault()} // Necessário para permitir o "Drop"
                        onDrop={() => handleDrop(index)}
                        className={`
                            w-36 rounded-md overflow-hidden border cursor-grab active:cursor-grabbing
                            transition-all duration-200 bg-white dark:bg-gray-800
                            ${draggedIndex === index ? "opacity-30 scale-95 border-blue-500 border-2" : "border-gray-200 dark:border-gray-600 hover:shadow-md hover:border-blue-300"}
                        `}
                    >
                        {/* Imagem (URL otimizada: também exibe HEIC) */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={getWatermarkedImage(url) ?? url}
                            alt={`Foto ${index + 1}`}
                            className="aspect-[4/3] w-full object-cover bg-gray-50 dark:bg-gray-700 pointer-events-none select-none"
                        />

                        <div className="flex divide-x divide-gray-200 dark:divide-gray-600 border-t border-gray-200 dark:border-gray-600">
                            <button
                                type="button"
                                onClick={() => moveImage(index, index - 1)}
                                disabled={isUploading || index === 0}
                                className={controlClass}
                                aria-label={`Mover foto ${index + 1} para antes`}
                                title="Mover para antes"
                            >
                                <ArrowLeft size={18} />
                            </button>
                            <button
                                type="button"
                                onClick={() => moveImage(index, index + 1)}
                                disabled={isUploading || index === value.length - 1}
                                className={controlClass}
                                aria-label={`Mover foto ${index + 1} para depois`}
                                title="Mover para depois"
                            >
                                <ArrowRight size={18} />
                            </button>
                            <button
                                type="button"
                                onClick={() => onRemove(url)}
                                disabled={isUploading}
                                className={`${controlClass} !text-red-700 dark:!text-red-400`}
                                aria-label={`Remover foto ${index + 1}`}
                                title="Remover imagem"
                            >
                                <X size={18} />
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {/* Área de Botão de Upload */}
            <div className="flex items-center gap-4 flex-wrap">
                <label className={`
                    flex min-h-[44px] items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition border border-gray-300 dark:border-gray-600
                    focus-within:ring-2 focus-within:ring-blue-500
                    ${isUploading ? "opacity-50 cursor-not-allowed" : ""}
                `}>
                    {isUploading ? <Loader2 className="animate-spin" size={20} /> : <Upload size={20} />}
                    <span className="font-medium text-sm">
                        {isUploading ? "Enviando..." : "Carregar Fotos"}
                    </span>
                    <input
                        type="file"
                        accept="image/*,.heic,.heif"
                        multiple // Permite selecionar vários arquivos
                        className="sr-only"
                        onChange={handleUpload}
                        disabled={isUploading}
                    />
                </label>

                {value.length === 0 && (
                    <span className="text-xs text-gray-400 flex items-center gap-1">
                        <ImageIcon size={14} /> Nenhuma foto selecionada
                    </span>
                )}

                {value.length > 1 && (
                    <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                        <GripHorizontal size={14} /> Use as setas (ou arraste) para reordenar
                    </span>
                )}
            </div>
        </div>
    );
}
