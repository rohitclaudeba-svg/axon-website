const inlineTag = "<\\/?(?:strong|b|em|i|u|span|a|font)(?:\\s[^>]*)?>";
const blank = `(?:\\s|&nbsp;|&#160;|\\u200B|<br[^>]*>|${inlineTag})*`;

const blankBlock = new RegExp(`<(p|div|h[1-6]|li|ul|ol|blockquote)(?:\\s[^>]*)?>${blank}<\\/\\1>`, "gi");
const breaksBeforeBlockEnd = /(?:\s|&nbsp;|<br[^>]*>)+(?=<\/(?:p|div|li|h[1-6])>)/gi;
const outerBreaks = /^(?:\s|&nbsp;|<br[^>]*>)+|(?:\s|&nbsp;|<br[^>]*>)+$/gi;

/**
 * Removes the blank lines an editor leaves behind (`<p><br></p>`), which would
 * otherwise show as large empty gaps. Text and images are never touched.
 */
export function trimBlankHtml(html: string): string {
  let result = html;
  let previous: string;
  do {
    previous = result;
    result = result.replace(blankBlock, "");
  } while (result !== previous); // A block can become blank once its blank children are gone.
  return result.replace(breaksBeforeBlockEnd, "").replace(outerBreaks, "");
}
