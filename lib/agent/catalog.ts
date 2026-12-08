import { aliasesFor } from "./aliases";
import { bausteine } from "../data/bausteine";
import type { Baustein } from "../data/types";

/** Erste Zeile gewinnt. Betrieb steht im Katalog vor den Lizenzen. */
export function agentBausteine(): Baustein[] {
  const seen = new Set<string>();
  const items: Baustein[] = [];
  for (const baustein of bausteine) {
    if (seen.has(baustein.id)) continue;
    seen.add(baustein.id);
    items.push(baustein);
  }
  return items;
}

export function agentBausteinById(id: string): Baustein | undefined {
  return agentBausteine().find((item) => item.id === id);
}

export function followsUserCount(baustein: Baustein): boolean {
  return (
    baustein.pricingModel !== "pauschal" && /user/i.test(baustein.unitLabel)
  );
}

function catalogLine(baustein: Baustein): string {
  const bits = [
    baustein.id,
    baustein.sectorId,
    baustein.product,
    baustein.name,
    baustein.unitLabel,
  ];
  if (baustein.incidentSwitch) bits.push("incident");
  if (baustein.pricingModel === "pauschal") bits.push("pauschal");
  if (baustein.auspraegungen?.length) {
    bits.push(
      baustein.auspraegungen
        .map((option) => `${option.id}=${option.name}`)
        .join(", "),
    );
  }
  const aliases = aliasesFor(baustein.id);
  if (aliases.length > 0) bits.push(`auch: ${aliases.join(", ")}`);
  return bits.join(" | ");
}

function isLicense(baustein: Baustein): boolean {
  return baustein.product === "Lizenzen" || baustein.product === "Addons";
}

export function buildRecognitionPrompt(): string {
  return [
    "Du liest ein beliebiges Verkaufsgespräch oder eine kurze Anweisung.",
    "Du extrahierst nur Fakten. Du wählst keine Produkt-IDs und nennst keine Preise.",
    "Spracherkennung ist oft fehlerhaft. «Noch offen» und «AI-Entwurf» sind Platzhalter.",
    "customer nur bei einem klaren Organisationsnamen, sonst null. Wer nicht betreut wird oder ein separater Tenant ist, ist nicht der Kunde.",
    "contactPerson ist die Person auf Kundenseite.",
    "userCount ist die Anzahl Personen mit betreutem Arbeitsplatz. «450, äh, 5» und «vierhundertfünfzig» sind 455. Ein «äh» mitten in der Zahl trennt sie nicht.",
    "Die Grösse des IT-Teams zählt nicht. Mitarbeitende ohne Computer zählen nicht. Wer nur ein Login braucht und keinen PC-Zugang, zählt nicht. Bewohner, Heime, Kunden, Jahre, Budgets und Prozente sind keine Userzahl.",
    "Eine Stückzahl für ein einzelnes Produkt ist nicht userCount. «Ein Backup», «ein Tenant» oder «Menge 1» lässt die Personenzahl stehen.",
    "licenseMode ist npo bei Nonprofit, Stiftung oder NPO-Konditionen, sonst null.",
    "wants: was sie von uns kaufen wollen, eine Sache pro Eintrag, in ihren Worten. Störung und Incident gehören nicht hierher.",
    "Was sie selbst betreiben oder ein anderer Partner behält, gehört nach notFromUs und nicht nach wants. «Selber», «selbst» oder «ab nächstem Jahr betreiben wir das» gilt auch für Intune oder Workplace, wenn der Name direkt davor fiel.",
    "ADSync, AD-Sync und AD Sync sind dieselbe Sache. Wollen sie die Störung oder den Sync abgedeckt haben, gehört das nach wants.",
    "notFromUs nur für die Leistung selbst: sie betreiben sie oder ein anderer Partner behält sie. «Keine Störung», «kein Incident», «keine Öffnungszeiten» ist nicht notFromUs.",
    "incidentWants: wo sie Störungsinformation oder Incident wollen. Gilt es für alles, ein Eintrag ohne Produktname. Gilt es nur für eine Leistung, den Produktnamen dazuschreiben.",
    "incidentDeclined: wo sie Störungsinformation oder Incident ausdrücklich nicht wollen. Dasselbe gilt ohne Produktname für alle Leistungen.",
    "unclear: was offen bleibt.",
    "Erfinde nichts.",
  ].join("\n");
}

export function buildAgentSystemPrompt(): string {
  const all = agentBausteine();
  const services = all.filter((item) => !isLicense(item));
  const licenses = all.filter(isLicense);
  return [
    "Du bekommst erkannte Fakten und einen Katalog.",
    "Für jeden Eintrag in wants suchst du höchstens eine id über den Namen oder den Alias.",
    "Was in notFromUs steht, setzt du nicht, auch wenn ein Name ähnlich ist.",
    "Kein Treffer bleibt in missing. Du wählst keine bloss ähnliche Zeile.",
    "Spracherkennung ist oft fehlerhaft. «Noch offen» und «AI-Entwurf» sind Platzhalter, keine Kundendaten.",
    "",
    "Erkennen:",
    "- customer nur bei einem klaren Organisationsnamen, sonst null. Eine Organisation, die sie nicht verwalten oder die ein separater Tenant ist, ist nicht der Kunde. Unklares Gehörtes kommt nach missing.",
    "- contactPerson ist die Person auf Kundenseite, nicht isolutions.",
    "- userCount übernimmst du aus den Fakten. Du rechnest die Zahl nicht neu.",
    "- licenseMode ist npo bei Nonprofit, Stiftung oder NPO-Konditionen, sonst null.",
    "",
    "Eine Zeile setzt du nur, wenn ihr Name oder ein Alias gemeint ist und der Kunde diese Leistung von uns will.",
    "Passt ein Alias, setzt du diese id. ADSync ist Monitoring Hybrid Identity. Du schreibst denselben Wunsch nicht zusätzlich nach missing.",
    "Enterprise Agreement, ein Vertrag, das Wort Kunde und das Wort Aufwand sind keine Produktzeile. «nach Aufwand» nur, wenn sie diese Stundenzeile kaufen wollen.",
    "Betreibt er sie selbst oder lässt sie ein anderer Partner, setzt du sie nicht.",
    "Trifft ein Wunsch keine Zeile, kommt er nach missing. Du hängst ihn nicht an eine andere Zeile.",
    "Passen mehrere Zeilen und er legt sich nicht fest, kommt die Wahl nach missing.",
    "incidentDeclined schaltet nur Incident aus. Die Zeile bleibt gesetzt, wenn sie in wants steht.",
    "incidentManagement true nur, wenn incidentWants diese Zeile meint oder allgemein gilt und die Zeile nicht in incidentDeclined steht. Sonst false, wenn abgelehnt, sonst null.",
    "selectedOptionId nur aus den genannten Ausprägungen. Security Level Advanced nur, wenn diese Ausprägung gemeint ist.",
    "Menge: pro User gleich userCount, pro Tenant und Pauschale 1, ausser es gibt eine eigene Stückzahl.",
    "changes enthält nur Zeilen, die du an- oder ausdrücklich abwählst.",
    "reply kurz auf deutsch und ohne Preise: was gesetzt ist, was bewusst nicht gesetzt ist, was offen ist.",
    "",
    "Betrieb und Services. id | sektor | gruppe | name | einheit | merkmale",
    services.map(catalogLine).join("\n"),
    "",
    "Lizenzen nur, wenn dieses Lizenzprodukt von uns geliefert werden soll.",
    licenses.map(catalogLine).join("\n"),
  ].join("\n");
}
