// Shared SQL filter fragments for Beauty Shelf & International Makeup APIs.
// Uses only verified database rows — never invents products, prices, brands or links.

export const EXCLUDE_VINCE_HAIR_DYE_PK_SQL = `NOT (
  (
    coalesce(brand, '') ~* '\\m(vince|vincé|vinci|vence)\\M'
    OR coalesce(name, '') ~* '\\m(vince|vincé|vinci|vence)\\M'
  )
  AND (
    coalesce(name, '') ~* '(hair\\s*colou?r|hair\\s*dye|hair\\s*tint|nurtural|his\\s*only|colou?r\\s*cream)'
    OR coalesce(category, '') ~* '(hair\\s*colou?r|hair\\s*dye|dye)'
    OR coalesce(ingredients_text, '') ~* 'colou?r\\s*cream\\s*ingredients'
  )
)`;

export const EXCLUDE_VINCE_HAIR_DYE_GLOBAL_SQL = `NOT (
  (
    coalesce(brands, '') ~* '\\m(vince|vincé|vinci|vence)\\M'
    OR coalesce(product_name, '') ~* '\\m(vince|vincé|vinci|vence)\\M'
  )
  AND (
    coalesce(product_name, '') ~* '(hair\\s*colou?r|hair\\s*dye|hair\\s*tint|coloration|nurtural|colou?r\\s*cream)'
    OR coalesce(categories, '') ~* '(hair.?colou?r|hair.?dye|coloration|hair.?tint)'
  )
)`;

// Curated studio-packshot luxury makeup, Sephora skincare, and Korean K-Beauty products.
export const CURATED_LUXURY_SQL = `coalesce(code, '') LIKE 'lux:%'`;
export const KOREAN_SKINCARE_SQL = `coalesce(code, '') LIKE 'kbeauty:%'`;
export const SEPHORA_SKINCARE_SQL = `(coalesce(code, '') LIKE 'sephskin:%' OR coalesce(code, '') LIKE 'kbeauty:%')`;

// High-end / luxury makeup brands allowlist (strict word boundaries to avoid false positives).
export const LUXURY_BRANDS_SQL = `(
  ${CURATED_LUXURY_SQL}
  OR coalesce(brands, '') ~* '(^|[,\\s-])(christian[-\\s]?dior|dior|chanel|rhode|ysl|yves[-\\s]?saint[-\\s]?laurent|giorgio[-\\s]?armani|armani[-\\s]?beauty|tom[-\\s]?ford|charlotte[-\\s]?tilbury|lanc[oô]me|est[eé]e[-\\s]?lauder|hourglass|pat[-\\s]?mcgrath|nars|fenty[-\\s]?beauty|givenchy|guerlain|bobbi[-\\s]?brown|laura[-\\s]?mercier|mac([-\\s]?cosmetics|-make-up-art-cosmetics)?|rare[-\\s]?beauty|huda[-\\s]?beauty|tarte|benefit)(\\y|$)'
)`;

// Matches clean high-end studio luxury makeup items first (no blurry supermarket snapshots or perfumes/deodorants).
export const LUXURY_MAKEUP_SQL = `(
  ${CURATED_LUXURY_SQL}
  OR (
    ${LUXURY_BRANDS_SQL}
    AND NOT (
      coalesce(categories, '') ~* '(perfume|parfum|eau.?de.?parfum|eau.?de.?toilette|fragrance|deodorant|d[eé]odorant|shower|bath|lozenges|hair|shampoo|cleanser|face.?wash|facial.?cream|body.?cream|creme-de-soin|hydratant-visage)'
      OR coalesce(product_name, '') ~* '(eau\\s+de\\s+parfum|eau\\s+de\\s+toilette|parf[uü]m|fragrance|d[eé]odorant|gel\\s+douche|shower\\s+gel|lozenges|cleansing\\s+(foam|oil|balm)|face\\s+wash|shampoo|sleeping\\s+masque|masque\\s+gel|cr[eè]me\\s+jour|super\\s+aqua|super\\s+potent|hydra\\s+beauty|hydra\\s+life|abeille\\s+royale|orchid[eé]e|revitalizing\\s+mist|allure\\s+homme|sauvage|j''adore|miss\\s+dior|fahrenheit|habit\\s+rouge|shalimar|black\\s+opium|la\\s+vie\\s+est\\s+belle|mon\\s+paris|dahlia\\s+divin|gentlemen\\s+only|l''interdit|aqua\\s+allegoria|petite\\s+robe|homme\\s+ideal|beau\\s+de\\s+jour|acqua\\s+di\\s+gi|armani\\s+code|stronger\\s+with\\s+you|y\\s+live|^y$|^si$|^skin\\s+care$|^gabrielle$)'
    )
    AND (
      coalesce(categories, '') ~* '(makeup|make-up|lipstick|lip|rouge|foundation|blush|bronzer|concealer|eyeshadow|mascara|powder|brow|nail)'
      OR coalesce(product_name, '') ~* '(lip|rouge|blush|bronzer|bronze|foundation|studio\\s+fix|pro\\s+filt|concealer|shape\\s+tape|shadow|eyeshadow|palette|tartelette|mascara|brow|cushion|tinted\\s+moisturizer|vernis|baume\\s+a\\s+l[eè]vres|pillow\\s+talk|hope\\s+faves|optimist)'
    )
  )
)`;

export const LUXURY_BRAND_PILLS = [
  "Dior",
  "CHANEL",
  "rhode",
  "Rare Beauty",
  "Charlotte Tilbury",
  "Yves Saint Laurent",
  "Armani Beauty",
  "Fenty Beauty",
  "NARS",
  "Huda Beauty",
  "Hourglass",
  "Estée Lauder",
  "Tom Ford",
  "Lancôme",
  "Pat McGrath Labs",
  "Givenchy",
] as const;

export const SEPHORA_SKINCARE_BRAND_PILLS = [
  "Glow Recipe",
  "Tatcha",
  "Summer Fridays",
  "The Ordinary",
  "Paula's Choice",
  "Supergoop!",
  "Caudalie",
  "Drunk Elephant",
  "La Mer",
  "Kiehl's",
  "rhode",
  "LANEIGE",
  "COSRX",
  "ANUA",
  "SKIN1004",
  "Beauty of Joseon",
  "innisfree",
  "Dr. Jart+",
  "Sulwhasoo",
  "belif",
] as const;

export const KBEAUTY_BRAND_PILLS = [
  "LANEIGE",
  "COSRX",
  "ANUA",
  "SKIN1004",
  "Beauty of Joseon",
  "innisfree",
  "Dr. Jart+",
  "Sulwhasoo",
  "belif",
] as const;
