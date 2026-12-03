type PersonalizeMessageOptions = {
  company: string;
  segment?: string | null | undefined;
  now?: Date;
};

const FEMININE_BUSINESS_WORDS = [
  "acaiteria", "academia", "agencia", "barbearia", "cafeteria",
  "casa", "clinica", "confeitaria", "consultoria", "doceria",
  "empresa", "escola", "farmacia", "floricultura", "hamburgueria",
  "imobiliaria", "lavanderia", "loja", "oficina", "otica",
  "padaria", "pastelaria", "pizzaria", "pousada", "sorveteria",
  "transportadora", "fisioterapia", "odontologia", "psicologia",
  "fonoaudiologia", "nutricao", "terapia", "dermatologia",
  "cardiologia", "pediatria", "ginecologia", "medicina",
  "veterinaria", "estetica", "urologia", "podologia",
  "acupuntura", "contabilidade", "advocacia",
];

const MASCULINE_BUSINESS_WORDS = [
  "acougue", "atelie", "bar", "centro", "consultorio",
  "coworking", "escritorio", "estudio", "hotel", "laboratorio",
  "mercado", "posto", "pub", "restaurante", "resort", "salao",
  "studio", "supermercado",
];

function normalizeBusinessText(value: string | null | undefined) {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function includesBusinessWord(value: string, word: string) {
  return (" " + value + " ").includes(" " + word + " ");
}

function articleFromDescriptor(value: string): "da" | "do" | null {
  const normalized = normalizeBusinessText(value);
  if (!normalized) return null;

  const descriptors = [
    ...FEMININE_BUSINESS_WORDS.map((word) => ({ word, article: "da" as const })),
    ...MASCULINE_BUSINESS_WORDS.map((word) => ({ word, article: "do" as const })),
  ].sort((a, b) => b.word.length - a.word.length);

  for (const descriptor of descriptors) {
    if (includesBusinessWord(normalized, descriptor.word)) return descriptor.article;
  }
  return null;
}

/**
 * The selected business segment is the strongest signal. When it is generic
 * or unavailable, known establishment words in the company name are used.
 * Unknown names return "de", avoiding a guessed grammatical gender.
 */
export function inferCompanyArticle(
  company: string,
  segment?: string | null,
): "da" | "do" | "de" {
  return articleFromDescriptor(segment ?? "") ??
    articleFromDescriptor(company) ??
    "de";
}

/** Uses Brasilia civil time even when the computer has another time zone. */
export function getBrasiliaGreeting(now: Date = new Date()): "Bom dia" | "Boa tarde" | "Boa noite" {
  const hourText = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now).find((part) => part.type === "hour")?.value;
  const hour = Number(hourText);
  if (hour >= 6 && hour < 12) return "Bom dia";
  if (hour >= 12 && hour < 18) return "Boa tarde";
  return "Boa noite";
}

function greetingForPosition(text: string, offset: number, greeting: string) {
  const before = text.slice(0, offset).trimEnd();
  const beginsNewSentence = !before || /[.!?]$/.test(before);
  return beginsNewSentence ? greeting : greeting.toLocaleLowerCase("pt-BR");
}

/**
 * Supports {saudacao}/{artigo}/{empresa}, existing saved templates with fixed
 * greetings, and article correction whether {empresa} is a placeholder or a
 * literal company name in the saved message.
 */
export function personalizeMessage(
  templateText: string,
  options: PersonalizeMessageOptions,
): string {
  const greeting = getBrasiliaGreeting(options.now);
  const article = inferCompanyArticle(options.company, options.segment);

  let message = templateText.replace(/\{saudacao\}/gi,
    (_match, offset: number, fullText: string) =>
      greetingForPosition(fullText, offset, greeting)
  );

  // Migrate existing user-created greetings at render/send time without
  // changing the saved template itself.
  message = message.replace(/\b(bom dia|boa tarde|boa noite)\b/gi,
    (_match, _oldGreeting: string, offset: number, fullText: string) =>
      greetingForPosition(fullText, offset, greeting)
  );

  // Adapt old templates that use an article immediately before {empresa}.
  message = message.replace(/\b(da|do|de)(\s+)(?=\{empresa\})/gi, article + "$2");
  message = message.replace(/\{artigo\}/gi, article);
  message = message.replace(/\{empresa\}/gi, options.company);

  // Also adapt saved templates where the company name was typed literally.
  // This keeps a stale "de Fisioterapia..." from surviving personalization.
  const companyName = options.company.trim();
  if (companyName) {
    let cursor = 0;
    while (cursor < message.length) {
      const companyIndex = message.toLocaleLowerCase("pt-BR")
        .indexOf(companyName.toLocaleLowerCase("pt-BR"), cursor);
      if (companyIndex < 0) break;

      const companyEnd = companyIndex + companyName.length;
      const nextCharacter = message[companyEnd] ?? "";
      if (nextCharacter && /[A-Za-zÀ-ÖØ-öø-ÿ0-9]/.test(nextCharacter)) {
        cursor = companyEnd;
        continue;
      }

      const prefix = message.slice(0, companyIndex);
      const articleMatch = /(^|\s)(da|do|de)(\s+)$/i.exec(prefix);
      if (articleMatch) {
        const replaceAt = prefix.length - articleMatch[0].length;
        const correctedPrefix =
          prefix.slice(0, replaceAt) + articleMatch[1] + article + articleMatch[3];
        message = correctedPrefix + message.slice(companyIndex);
        cursor = correctedPrefix.length + companyName.length;
      } else {
        cursor = companyEnd;
      }
    }
  }

  return message;
}
