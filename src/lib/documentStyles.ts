/** Relative addresses mean nothing in the page a PDF is printed from, so fonts and images would be missing there. */
export const absoluteUrls = (css: string, base: string): string =>
  css.replace(/url\("(?!data:|#)([^"]+)"\)/g, (match, address: string) => {
    try {
      return `url("${new URL(address, base).href}")`;
    } catch {
      return match;
    }
  });

/** Every rule applied to the current page, so that a PDF is printed with the same look as the preview. */
export const collectDocumentStyles = (): string =>
  Array.from(document.styleSheets)
    .map((styleSheet) => {
      try {
        const css = Array.from(styleSheet.cssRules).map((rule) => rule.cssText).join("");
        return absoluteUrls(css, styleSheet.href ?? document.baseURI);
      } catch (e) {
        console.warn("Could not read stylesheet rules", e);
        return "";
      }
    })
    .join("\n");
