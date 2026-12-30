export function htmlNeedsThree(html: string): boolean {
  return /three\.js|three@|from ['\"]three/.test(html);
}
export function hydrateThreeHtml(html: string): string {
  return html;
}
