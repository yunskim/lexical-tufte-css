/** Lexical flags accepted for new Tufte text and publication.
 * Legacy JSON remains readable so authors can inspect and correct it. */
export const TUFTE_MARKS = {code:16,strong:1,em:2,sup:64} as const;
export const TUFTE_FORMATS = {code:TUFTE_MARKS.code,bold:TUFTE_MARKS.strong,
 italic:TUFTE_MARKS.em,superscript:TUFTE_MARKS.sup} as const;
const mask = Object.values(TUFTE_MARKS).reduce<number>((all, flag) => all | flag, 0);
export function isTufteTextFormat(value: number): boolean {
 return Number.isInteger(value) && value >= 0 && value <= mask && (value & ~mask) === 0;
}
