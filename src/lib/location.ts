import { normalizeBrazilianStateCode } from "./brazil-locations";

export function normalizeLocationText(value: string | null | undefined) {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeStateCode(value: string | null | undefined) {
  return normalizeBrazilianStateCode(value) || (value ?? "").trim().toUpperCase();
}

/** Explicit aliases only; never match a similar-sounding town in another UF. */
export function canonicalMunicipalityName(value: string | null | undefined, state?: string | null) {
  const key=normalizeLocationText(value);
  const uf=normalizeStateCode(state);
  const aliases:Record<string,readonly [string,string]>={
    "barao de monte alto":["MG","barao do monte alto"],
    "santo antonio do leverger":["MT","santo antonio de leverger"],
    "gracho cardoso":["SE","graccho cardoso"],
    "olho dagua do piaui":["PI","olho d agua do piaui"],
    "muquem de sao francisco":["BA","muquem do sao francisco"],
    "santa teresinha":["BA","santa terezinha"],
    "dona eusebia":["MG","dona euzebia"],
    "sao thome das letras":["MG","sao tome das letras"],
    "sao caetano":["PE","sao caitano"],
    "augusto severo":["RN","campo grande"],
    "augusto severo campo grande":["RN","campo grande"],
    "januario cicco boa saude":["RN","januario cicco"],
    "boa saude":["RN","januario cicco"],
    "amparo de sao francisco":["SE","amparo do sao francisco"],
    "florin ia":["SP","florinea"],
    "florinia":["SP","florinea"],
    "fortaleza do tabocao":["TO","tabocao"],
  };
  const alias=aliases[key];
  return alias && (!uf||alias[0]===uf) ? alias[1] : key;
}

export function sameLocation(
  left: { city?: string | null | undefined; state?: string | null | undefined },
  right: { city?: string | null | undefined; state?: string | null | undefined },
) {
  return (
    canonicalMunicipalityName(left.city,left.state) === canonicalMunicipalityName(right.city,right.state) &&
    normalizeStateCode(left.state) === normalizeStateCode(right.state)
  );
}

export function makeLocationKey(city: string, state: string) {
  return `${normalizeLocationText(city)}|${normalizeStateCode(state)}`;
}
