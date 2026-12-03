/// <reference lib="deno.ns" />
import {
  getBrasiliaGreeting,
  inferCompanyArticle,
  personalizeMessage,
} from "./personalize-message.ts";

function assert(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}

Deno.test("saudação usa o horário de Brasília nos três períodos e nas viradas", () => {
  assert(getBrasiliaGreeting(new Date("2026-12-03T05:59:00-03:00")) === "Boa noite",
    "05:59 local should still be Boa noite");
  assert(getBrasiliaGreeting(new Date("2026-12-03T06:00:00-03:00")) === "Bom dia",
    "06:00 local should be Bom dia");
  assert(getBrasiliaGreeting(new Date("2026-12-03T11:59:00-03:00")) === "Bom dia",
    "11:59 local should still be Bom dia");
  assert(getBrasiliaGreeting(new Date("2026-12-03T12:00:00-03:00")) === "Boa tarde",
    "12:00 local should be Boa tarde");
  assert(getBrasiliaGreeting(new Date("2026-12-03T17:59:00-03:00")) === "Boa tarde",
    "17:59 local should still be Boa tarde");
  assert(getBrasiliaGreeting(new Date("2026-12-03T18:00:00-03:00")) === "Boa noite",
    "18:00 local should be Boa noite");
  assert(getBrasiliaGreeting(new Date("2026-12-04T05:59:00-03:00")) === "Boa noite",
    "05:59 next day should still be Boa noite");
});

Deno.test("article uses the selected business segment before company-name clues", () => {
  assert(inferCompanyArticle("Restaurante Central", "Padaria") === "da",
    "Selected Padaria segment should take priority");
  assert(inferCompanyArticle("Padaria Central", "Restaurante") === "do",
    "Selected Restaurante segment should take priority");
});

Deno.test("article recognizes common feminine and masculine establishment names", () => {
  assert(inferCompanyArticle("Padaria Central") === "da", "Padaria is feminine");
  assert(inferCompanyArticle("Clínica São João") === "da", "Clínica is feminine");
  assert(inferCompanyArticle("Fisioterapia uroginecológica domiciliar") === "da",
    "Fisioterapia is feminine, including descriptive business names");
  assert(inferCompanyArticle("Odontologia Integrada") === "da", "Odontologia is feminine");
  assert(inferCompanyArticle("Restaurante Central") === "do", "Restaurante is masculine");
  assert(inferCompanyArticle("Escritório Silva") === "do", "Escritório is masculine");
  assert(inferCompanyArticle("Marca XPTO") === "de", "Unknown brand must not be guessed");
});

Deno.test("personalization adapts old greeting and da/do text and supports new placeholders", () => {
  const oldTemplate = "Olá, bom dia! Conheci o trabalho da {empresa}.";
  const feminine = personalizeMessage(oldTemplate, {
    company: "Padaria Central",
    segment: "Padaria",
    now: new Date("2026-12-03T15:00:00-03:00"),
  });
  assert(feminine === "Olá, boa tarde! Conheci o trabalho da Padaria Central.",
    "Old greeting and feminine article should adapt");

  const masculine = personalizeMessage(oldTemplate, {
    company: "Restaurante Central",
    segment: "Restaurante",
    now: new Date("2026-12-03T21:00:00-03:00"),
  });
  assert(masculine === "Olá, boa noite! Conheci o trabalho do Restaurante Central.",
    "Old greeting and masculine article should adapt");

  const newTemplate = "{saudacao}! Conheci o trabalho {artigo} {empresa}.";
  const newPreview = personalizeMessage(newTemplate, {
    company: "Clínica São João",
    segment: "Clínica Médica",
    now: new Date("2026-12-03T09:00:00-03:00"),
  });
  assert(newPreview === "Bom dia! Conheci o trabalho da Clínica São João.",
    "New placeholders should adapt");

  const healthcare = personalizeMessage("Conheci o trabalho de {empresa}.", {
    company: "Fisioterapia uroginecológica domiciliar",
    segment: "Fisioterapia",
    now: new Date("2026-12-03T09:00:00-03:00"),
  });
  assert(healthcare === "Conheci o trabalho da Fisioterapia uroginecológica domiciliar.",
    "Healthcare message with a placeholder should replace 'de' automatically");

  const literalHealthcare = personalizeMessage(
    "Conheci o trabalho de Fisioterapia uroginecológica domiciliar.",
    {
      company: "Fisioterapia uroginecológica domiciliar",
      segment: "Saúde",
      now: new Date("2026-12-03T09:00:00-03:00"),
    },
  );
  assert(literalHealthcare === "Conheci o trabalho da Fisioterapia uroginecológica domiciliar.",
    "Healthcare message with a literal company name should replace 'de' automatically");

});
