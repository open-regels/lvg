## Wat is een URI?

### Definitie

Een **URI (Uniform Resource Identifier)** is een unieke identificator die wordt gebruikt om bronnen (resources) op het web te identificeren. Het is vergelijkbaar met een adres dat precies aangeeft waar iets te vinden is, maar dan voor digitale objecten en concepten.

### Verschil tussen URL en URI

Hoewel de termen vaak door elkaar gebruikt worden, is er een belangrijk verschil:

| Term | Betekenis | Voorbeeld | Functie |
|------|-----------|-----------|---------|
| **URI** | Uniform Resource **Identifier** | `https://regels.overheid.nl/properties/lange-hilleweg-73b` | **Identificeert** een bron |
| **URL** | Uniform Resource **Locator** | `https://www.kadaster.nl/perceel/G3916` | **Lokaliseert** een bron (waar te vinden) |

**Simpel gezegd:**
- Een **URI** is een **naam** (identificatie)
- Een **URL** is een **adres** (locatie)
- Elke URL is een URI, maar niet elke URI is een URL

### Waarom URI's Belangrijk Zijn in RDF

In RDF worden URI's gebruikt om **alles** uniek te identificeren:

1. **Objecten**: Een specifieke woning
2. **Eigenschappen**: "heeft energielabel", "gelegen in"
3. **Concepten**: "energielabel C", "gemeente Rotterdam"
4. **Relaties**: Verbindingen tussen objecten

### Anatomie van een URI

Een typische URI in ons systeem ziet er zo uit:

```
https://regels.overheid.nl/properties/lange-hilleweg-73b
└─────┬─────┘ └────────┬──────────┘ └────┬─────┘ └──────┬──────┘
   Scheme          Authority          Path      Identifier
  (Protocol)       (Domein)        (Categorie)   (Unieke ID)
```

**Onderdelen:**
- **Scheme** (`https`): Het protocol
- **Authority** (`regels.overheid.nl`): Het domein (wie beheert deze URI's)
- **Path** (`/properties/`): De categorie of type bron
- **Identifier** (`lange-hilleweg-73b`): De unieke identificator

### Voorbeelden uit lvg.open-regels.nl

#### 1. Woning URI
```
https://regels.overheid.nl/properties/lange-hilleweg-73b
```
- Identificeert: Een specifieke woning op Lange Hilleweg 73 B
- Type: Property (woning)
- Uniek: Gebaseerd op adres

#### 2. Organisatie URI
```
https://regels.overheid.nl/organizations/rotterdam
```
- Identificeert: Gemeente Rotterdam
- Type: Organization (organisatie)
- Uniek: Gebaseerd op gemeentenaam

#### 3. Parameter URI
```
https://regels.overheid.nl/parameters/roof-insulation/r-value-target-6
```
- Identificeert: Een specifieke dakisolatie parameter (R-waarde 6.0)
- Type: Parameter
- Uniek: Binnen de context van dakisolatie

#### 4. WOZ-waarde URI
```
https://regels.overheid.nl/properties/lange-hilleweg-73b/woz-2025
```
- Identificeert: WOZ-waarde van een woning voor het jaar 2025
- Type: Parameter value (temporeel)
- Uniek: Combinatie van woning + jaar

#### 5. Wetgeving URI (BWB)
```
https://identifier.overheid.nl/tooi/def/thes/kern/c_BWBR0005645
```
- Identificeert: Wet waardering onroerende zaken (WOZ)
- Type: Legal resource (wettelijke bron)
- Uniek: BWB-nummer (BWBR0005645)

### URI's in RDF Triples

URI's worden gebruikt in alle drie posities van een RDF triple:

```turtle
<https://regels.overheid.nl/properties/lange-hilleweg-73b>
    <http://purl.org/dc/terms/title>
    "Lange Hilleweg 73 B"@nl .

└────────────┬────────────────────┘ └────────┬──────────┘ └────┬────┘
          Subject                        Predicate          Object
          (URI)                            (URI)           (Literal)
```

**Uitleg:**
- **Subject URI**: De woning die we beschrijven
- **Predicate URI**: De eigenschap "title" uit Dublin Core
- **Object**: Kan een URI zijn (verwijzing naar andere bron) of een literal (tekst/getal)

### Voordelen van URI's

#### 1. Wereldwijde Uniciteit

Geen twee bronnen hebben dezelfde URI:

```turtle
# Onze woning
<https://regels.overheid.nl/properties/lange-hilleweg-73b>

# Een andere woning met hetzelfde adres in een andere stad
<https://regels.overheid.nl/properties/amsterdam/lange-hilleweg-73b>
```

#### 2. Dereferenceable (Opvraagbaar)

Een goede URI kan je "opvragen" om meer informatie te krijgen:

```bash
# HTTP GET request naar de URI
GET https://regels.overheid.nl/properties/lange-hilleweg-73b

# Geeft RDF/TTL terug met alle informatie over de woning
```

#### 3. Linked Data

URI's kunnen naar elkaar verwijzen, waardoor een web van gekoppelde data ontstaat:

```turtle
# Woning verwijst naar gemeente
<https://regels.overheid.nl/properties/lange-hilleweg-73b>
    cv:hasCompetentAuthority <https://regels.overheid.nl/organizations/rotterdam> .

# Gemeente heeft eigen informatie
<https://regels.overheid.nl/organizations/rotterdam>
    skos:prefLabel "Gemeente Rotterdam"@nl ;
    foaf:homepage <https://www.rotterdam.nl> .
```

#### 4. Versiebeheer

URI's kunnen versies bevatten:

```turtle
# Wet WOZ - algemeen
<https://identifier.overheid.nl/tooi/def/thes/kern/c_BWBR0005645>

# Wet WOZ - specifieke versie
<https://identifier.overheid.nl/tooi/def/thes/kern/c_BWBR0005645/2025-01-01>
```

### URI Best Practices

#### 1. Gebruik Betekenisvolle Paden

❌ **Slecht:**
```
https://regels.overheid.nl/12345
```

✅ **Goed:**
```
https://regels.overheid.nl/properties/lange-hilleweg-73b
```

#### 2. Gebruik Lowercase en Koppeltekens

❌ **Slecht:**
```
https://regels.overheid.nl/Properties/Lange_Hilleweg_73B
```

✅ **Goed:**
```
https://regels.overheid.nl/properties/lange-hilleweg-73b
```

#### 3. Maak URI's Persistent

Een URI moet stabiel blijven, ook als de implementatie verandert:

```
✅ https://regels.overheid.nl/properties/lange-hilleweg-73b
   (Blijft hetzelfde, ongeacht database of technologie)
```

#### 4. Gebruik Hiërarchische Structuur

```
https://regels.overheid.nl/properties/lange-hilleweg-73b
                                      └─ woz-2025
                                      └─ energy-label
                                      └─ building-data
```

### URI Patronen in lvg.open-regels.nl

#### Overzicht

| Resource Type | URI Patroon | Voorbeeld |
|---------------|-------------|-----------|
| Woning | `/properties/{id}` | `/properties/lange-hilleweg-73b` |
| Organisatie | `/organizations/{id}` | `/organizations/rotterdam` |
| Parameter | `/parameters/{service}/{param-id}` | `/parameters/roof-insulation/r6` |
| WOZ-waarde | `/properties/{id}/woz-{year}` | `/properties/lange-hilleweg-73b/woz-2025` |
| Energielabel | `/properties/{id}/energy-label` | `/properties/lange-hilleweg-73b/energy-label` |
| Aannemer | `/contractors/{id}` | `/contractors/isolatiegroep-rotterdam` |
| Regel | `/rules/{id}` | `/rules/aow-regel-2024` |

### URI's vs Identifiers

Let op het verschil tussen de **volledige URI** en de **identifier**:

```turtle
# Volledige URI (wordt gebruikt in RDF)
<https://regels.overheid.nl/properties/lange-hilleweg-73b>

# Korte identifier (voor mensen leesbaar, gebruikt in documentatie)
dct:identifier "G-3916" .
```

**Wanneer gebruik je wat?**
- **URI**: In RDF triples, voor koppeling tussen systemen
- **Identifier**: Voor weergave aan gebruikers, in rapporten

### Namespace Prefixes en URI's

Om URI's korter en leesbaarder te maken, gebruiken we namespace prefixes:

```turtle
# Zonder prefix (volledig)
<http://purl.org/dc/terms/title> "Woning"@nl .

# Met prefix (verkort)
@prefix dct: <http://purl.org/dc/terms/> .
dct:title "Woning"@nl .
```

**Hoe werkt dit?**
1. Definieer prefix: `@prefix dct: <http://purl.org/dc/terms/>`
2. Gebruik prefix + term: `dct:title`
3. Wordt automatisch uitgebreid naar: `<http://purl.org/dc/terms/title>`

### URI Resolutie

Wat gebeurt er als je een URI "opvraagt"?

```
1. Browser/Client vraagt URI op:
   GET https://regels.overheid.nl/properties/lange-hilleweg-73b
   
2. Server herkent Accept header en geeft RDF terug:
   Content-Type: text/turtle
   
3. Client ontvangt complete informatie over de woning in TTL-formaat
```

### Samenvatting

Een URI is:
- ✅ Een **unieke identificator** voor bronnen
- ✅ **Wereldwijd uniek** - geen conflicten mogelijk
- ✅ **Persistent** - blijft hetzelfde in de tijd
- ✅ **Dereferenceable** - kan worden opgevraagd voor meer informatie
- ✅ **Linkable** - kan verwijzen naar andere URI's
- ✅ De **basis van Linked Data** en het Semantisch Web

**In de context van lvg.open-regels.nl:**
URI's identificeren woningen, organisaties, energielabels, WOZ-waarden, parameters, regels en alle andere bronnen in ons systeem. Ze maken het mogelijk dat verschillende systemen (Kadaster, BAG, gemeenten, aannemers) met dezelfde objecten kunnen werken zonder verwarring.