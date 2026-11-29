/**
 * BoostUp UI copy uses text and vector icons rather than emoji.
 * Clean display text only; never rewrite user input, stored content, or IDs.
 */
const emojiSequence = /(?:\p{Regional_Indicator}{1,2}|[#*0-9]\uFE0F?\u20E3|(?:(?![©®™])\p{Extended_Pictographic})(?:\uFE0E|\uFE0F)?\p{Emoji_Modifier}?(?:\u200D(?:(?![©®™])\p{Extended_Pictographic})(?:\uFE0E|\uFE0F)?\p{Emoji_Modifier}?)*[\u{E0020}-\u{E007F}]*|\p{Emoji_Modifier})/gu;

export function stripDisplayEmoji(value: string): string {
  const cleaned = value.replace(emojiSequence, "");
  return cleaned === value ? value : cleaned.replace(/[ \t]{2,}/g, " ").trim();
}

// Only the localized display view of CMS content is cleaned. Keep the raw
// editor versions, navigation targets, identifiers and style settings intact.
const structuralKeys = /^(?:id|key|sku|slug|handle|code|type|role|value|href|src|url|image|icon|className|target|email|phone|typography|textStyles|pricing|badgeVisible|social|color|font|style)$|(?:Url|Href|Src|Id)$/i;

export function cleanSiteDisplayContent<T>(value: T): T {
  if (typeof value === "string") {
    if (/^(?:https?:\/\/|mailto:|tel:|\/|#)/i.test(value)) return value;
    return stripDisplayEmoji(value) as T;
  }
  if (Array.isArray(value)) return value.map(cleanSiteDisplayContent) as T;
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [
      key,
      structuralKeys.test(key) ? entry : cleanSiteDisplayContent(entry),
    ])) as T;
  }
  return value;
}
