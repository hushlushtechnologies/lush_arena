import localFont from "next/font/local";
/** Archivo for Latin letters and numbers (also narrow and wide), Alexandria for Arabic. Both are served from this application. The stand-in while Archivo loads is in packages/ui/src/styles.css. Licences: packages/ui/src/fonts/LICENSES.txt */
const archivo = localFont({ src: "../../../../packages/ui/src/fonts/archivo.woff2", variable: "--archivo", weight: "100 900", display: "swap", adjustFontFallback: false, declarations: [{ prop: "font-stretch", value: "62% 125%" }] });
const alexandria = localFont({ src: "../../../../packages/ui/src/fonts/alexandria.woff2", variable: "--alexandria", weight: "100 900", display: "swap", preload: false, adjustFontFallback: false, declarations: [{ prop: "unicode-range", value: "U+0600-06FF, U+0750-077F, U+FB50-FDFF, U+FE70-FEFC" }] });
export const fonts = `${archivo.variable} ${alexandria.variable}`;
