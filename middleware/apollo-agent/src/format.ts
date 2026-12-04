/**
 * Sanitizes Latin-1 / CP1252 strings from Apolo GesCom and formats uppercase
 * product names into clean Title Case while preserving common Spanish prepositions and units.
 */

const CORRUPTED_PATTERNS: Array<[RegExp, string]> = [
  [/([a-zA-Z])ci\uFFFDn\b/gi, "$1ción"],
  [/([a-zA-Z])si\uFFFDn\b/gi, "$1sión"],
  [/tama\uFFFDo/gi, "tamaño"],
  [/ba\uFFFDo/gi, "baño"],
  [/pa\uFFFDo/gi, "paño"],
  [/ca\uFFFDo/gi, "caño"],
  [/jab\uFFFDn/gi, "jabón"],
  [/bid\uFFFDn/gi, "bidón"],
  [/lim\uFFFDn/gi, "limón"],
  [/algod\uFFFDn/gi, "algodón"],
  [/l\uFFFDquido/gi, "líquido"],
  [/l\uFFFDquida/gi, "líquida"],
  [/qu\uFFFDmico/gi, "químico"],
  [/higi\uFFFDnico/gi, "higiénico"],
  [/ec\uFFFDlogico/gi, "ecológico"],
  [/arom\uFFFDtico/gi, "aromático"],
  [/concentr\uFFFDdo/gi, "concentrado"],
];

const LOWERCASE_CONNECTORS = new Set([
  "de",
  "del",
  "la",
  "las",
  "el",
  "los",
  "en",
  "y",
  "e",
  "o",
  "u",
  "para",
  "por",
  "con",
  "sin",
  "a",
  "al",
  "x",
]);

const UNIT_REPLACEMENTS: Record<string, string> = {
  lts: "Lts",
  "lts.": "Lts.",
  lt: "Lt",
  "lt.": "Lt.",
  l: "L",
  ml: "ml",
  "ml.": "ml",
  cc: "cc",
  "cc.": "cc",
  kg: "Kg",
  "kg.": "Kg",
  kgs: "Kg",
  gr: "g",
  grs: "g",
  "grs.": "g",
  g: "g",
  cm: "cm",
  mm: "mm",
  un: "Un.",
  "un.": "Un.",
  unid: "Unid.",
  ph: "pH",
  uv: "UV",
  pvc: "PVC",
  led: "LED",
};

export function cleanGescomText(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  let str = String(value).replace(/\s+/g, " ").trim();
  if (!str) return "";

  if (/[\u00C2-\u00C5][\u0080-\u00BF]/.test(str)) {
    try {
      const fixed = Buffer.from(str, "binary").toString("utf8");
      if (!fixed.includes("\uFFFD")) {
        str = fixed.replace(/\s+/g, " ").trim();
      }
    } catch {
      // Keep original string if decoding fails.
    }
  }

  if (str.includes("\uFFFD")) {
    for (const [pattern, replacement] of CORRUPTED_PATTERNS) {
      str = str.replace(pattern, replacement);
    }
  }

  return str;
}

function formatToken(token: string, isFirstWord: boolean): string {
  const lower = token.toLowerCase();

  if (UNIT_REPLACEMENTS[lower]) {
    return UNIT_REPLACEMENTS[lower];
  }

  // Handle combined numbers + units like "500CC", "5LTS", "250G", "1L".
  const numericUnitMatch = lower.match(
    /^(\d+(?:[.,]\d+)?)(lts?\.?|ml\.?|cc\.?|kgs?\.?|grs?\.?|g|cm|mm|l)$/,
  );
  if (numericUnitMatch) {
    const [, amount, rawUnit] = numericUnitMatch;
    const normalizedUnit = UNIT_REPLACEMENTS[rawUnit] || rawUnit;
    return `${amount} ${normalizedUnit}`;
  }

  if (!isFirstWord && LOWERCASE_CONNECTORS.has(lower)) {
    return lower;
  }

  // Preserve leading parenthesis or punctuation when capitalizing (e.g. "(BLANCO)" -> "(Blanco)").
  return lower.replace(
    /^([^a-zA-Záéíóúñü]*)([a-zA-Záéíóúñü])/,
    (_, prefix: string, first: string) => {
      return `${prefix}${first.toUpperCase()}`;
    },
  );
}

export function formatProductName(rawText: string): string {
  const clean = cleanGescomText(rawText);
  if (!clean) return "";

  const tokens = clean.split(" ").filter(Boolean);
  return tokens
    .map((token, index) => formatToken(token, index === 0))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}
