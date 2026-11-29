"use client";

import { useState } from "react";
import Image, { type ImageProps } from "next/image";
import { ImageOff } from "lucide-react";

type SafeImageProps = ImageProps & {
  /** Miniaturas: mostra só o ícone na alternativa visual */
  compact?: boolean;
};

// next/image com alternativa visual: foto quebrada nunca exibe o texto `alt` sobre os badges.
// O container precisa ser `relative` (mesma exigência do `fill`).
export function SafeImage({ src, alt, compact = false, ...props }: SafeImageProps) {
  // Guarda qual `src` falhou, para a troca de foto na galeria tentar de novo
  const [failedSrc, setFailedSrc] = useState<ImageProps["src"] | null>(null);

  if (failedSrc === src) {
    return (
      <div
        role="img"
        aria-label={`${alt} (foto indisponível)`}
        className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400"
      >
        <ImageOff size={compact ? 18 : 28} aria-hidden="true" />
        {!compact && <span className="text-[10px] font-bold uppercase">Foto indisponível</span>}
      </div>
    );
  }

  return <Image {...props} src={src} alt={alt} onError={() => setFailedSrc(src)} />;
}
