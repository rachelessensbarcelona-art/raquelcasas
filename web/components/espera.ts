import type { CSSProperties } from "react";

/* style="--espera:.1s" del origen, como propiedad personalizada de CSS. */
export const espera = (valor: string) => ({ "--espera": valor }) as CSSProperties;
