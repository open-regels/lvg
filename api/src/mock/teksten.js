// Mock copy for the places where the design still had placeholders: card texts, explanations
// behind the info buttons, and link texts. Written for this sandbox in B1 Dutch; not reviewed
// by G&B or the source holders. Owner's decision of 19 November 2026 (plan Task 22).

export const WONEN_KAARTEN = {
  woningeigenaar:
    'Bekijk de gegevens van uw koopwoning: de kadastrale gegevens, de WOZ-waarde en het energielabel. U ziet ook wat betere dakisolatie kost en oplevert.',
  huurder:
    'Huurt u een woning? Hier vindt u straks de gegevens over uw huurwoning en over huurtoeslag.',
  toestemmingen:
    'Bekijk aan welke bedrijven u toestemming hebt gegeven om gegevens over uw woning op te halen. U kunt een toestemming hier ook intrekken.',
};

export const WOZ_UITLEG = {
  waarde: 'De waarde van uw woning volgens uw gemeente, op de waardepeildatum.',
  waardepeildatum: 'De datum waarop de gemeente de waarde van uw woning heeft bepaald.',
  grondoppervlakte: 'De grootte van de grond die bij uw woning hoort.',
  objectnummer: 'Het nummer waarmee de gemeente uw woning in de WOZ-registratie bijhoudt.',
  objecttype: 'Het soort woning volgens de WOZ-registratie.',
  taxatieverslag:
    'In het taxatieverslag leest u hoe de gemeente de waarde van uw woning heeft bepaald.',
};

export const ISDE = {
  tekst: 'Bekijk uw ISDE-gegevens',
  uitleg:
    'ISDE is een subsidie voor isolatie, warmtepompen en zonneboilers. Hier ziet u welke ISDE-subsidie u eerder voor deze woning hebt gekregen.',
};

// Kadaster products that cost money; the link leads to the Kadaster's website.
export const KADASTER_PRODUCTEN = [
  'Beperkte rechten',
  'Hypotheekbedrag',
  'Hypotheekgever',
  'Hypotheeknemer',
  'Zakelijke rechten',
];
export const KADASTER_PRODUCT_LINK = 'Bestel bij het Kadaster';

// Websites of the municipalities that value the mock properties; the fictional towns have none.
export const GEMEENTE_WEBSITES = {
  Rotterdam: { tekst: 'www.rotterdam.nl', href: 'https://www.rotterdam.nl/' },
};

export const LVG_WEBSITE = { tekst: 'lvg.open-regels.nl', href: 'https://lvg.open-regels.nl/' };

const opsomming = (woorden) =>
  woorden.length < 2 ? woorden.join('') : `${woorden.slice(0, -1).join(', ')} of ${woorden.at(-1)}`;

/**
 * The consent text per contractor (spec, "Contract additions for Part 3"): a short summary,
 * and the full text in paragraphs separated by a blank line. Sample text, owner's decision of
 * 1 December 2026; not reviewed by a lawyer, G&B or Logius.
 */
export const toestemmingstekst = (naam, termijnDagen) => ({
  kort: `U deelt eenmalig gegevens over uw woning en dak, zodat ${naam} een offerte kan maken. U kunt deze toestemming later intrekken.`,
  juridisch: [
    'Voorbeeldtekst. Deze tekst is gemaakt voor deze proefomgeving en is niet juridisch gecontroleerd.',
    `Met deze toestemming mag ${naam} de gegevens ophalen die u hierboven ziet. Het bedrijf gebruikt ze alleen om een offerte voor dakisolatie te maken. Het mag de gegevens niet voor iets anders gebruiken en niet aan anderen geven.`,
    `U kiest zelf hoe lang het bedrijf de gegevens mag ophalen: ${opsomming(termijnDagen.map(String))} dagen. Daarna kan het bedrijf de gegevens niet meer ophalen. Gegevens die het al heeft, bewaart het niet langer dan nodig is voor de offerte.`,
    'Meedoen is vrijwillig. Geeft u geen toestemming, dan heeft dat geen gevolgen voor u. U kunt ook zelf contact opnemen met een aannemer.',
    'U kunt deze toestemming altijd intrekken via Beheer gegevens. Vanaf dat moment kan het bedrijf de gegevens niet meer ophalen.',
    `Onder de AVG (Algemene verordening gegevensbescherming) hebt u rechten bij ${naam}. U mag vragen welke gegevens het bedrijf van u heeft, en u mag vragen om die gegevens te verbeteren of te verwijderen. Hebt u een klacht over hoe het bedrijf met uw gegevens omgaat? Dan kunt u die indienen bij de Autoriteit Persoonsgegevens.`,
  ].join('\n\n'),
});

// Beheer gegevens (Part 4). The texts of the four statuses, as the pages and the CSV show them;
// the API decides the status itself (resources/toestemmingen.js).
export const STATUS_TEKSTEN = {
  actief: 'Actief · nog niet opgehaald',
  opgehaald: 'Opgehaald · nog geldig',
  verlopen: 'Verlopen',
  ingetrokken: 'Ingetrokken',
};

export const DATUM_LABELS = {
  actief: 'Geldig tot',
  opgehaald: 'Geldig tot',
  verlopen: 'Verlopen op',
  ingetrokken: 'Ingetrokken op',
};

// The log of a consent (FR-31).
export const LOG_TEKSTEN = {
  gegeven: 'Toestemming gegeven',
  opgehaald: (naam) => `Gegevens opgehaald door ${naam}`,
  verlopen: 'Toestemming verlopen',
  ingetrokken: 'Toestemming ingetrokken',
};

/** After data was fetched: what the citizen can do about it, under the AVG (FR-24, FR-25). */
export const opgehaaldUitleg = (naam, datumTekst) =>
  `Op ${datumTekst} heeft ${naam} al gegevens opgehaald. Die gegevens staan nu bij het bedrijf. Wilt u dat het bedrijf ze verwijdert? Dat vraagt u zelf aan het bedrijf. Dat is uw recht volgens de privacywet (AVG).`;

/**
 * A mock privacy contact per contractor, on the reserved .example domain, so no real address is
 * ever shown: "DakTotaal B.V." gives privacy@daktotaal-b-v.example.
 */
export const privacyContact = (naam) => ({
  naam: 'Privacyfunctionaris',
  email: `privacy@${naam
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')}.example`,
});

export const AL_INGETROKKEN =
  'Deze toestemming is al ingetrokken of verlopen. Bekijk het overzicht.';
