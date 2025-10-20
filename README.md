# Managementsamenvatting: RDF & Linked Data Architectuur
## Woninginformatie Dashboard (lvg.open-regels.nl)

**Versie:** 1.0  
**Datum:** 20 oktober 2025  
**Applicatie:** Mijn Woning Overzicht

---

## Inhoudsopgave

1. [Introductie](#introductie)
2. [Wat is RDF (Linked Data)?](#wat-is-rdf-linked-data)
3. [Wat is een TTL-bestand?](#wat-is-een-ttl-bestand)
4. [Namespaces Begrijpen](#namespaces-begrijpen)
5. [Informatiearchitectuur met RDF](#informatiearchitectuur-met-rdf)
6. [Twee-lagen Architectuur](#twee-lagen-architectuur)
7. [Voordelen & Gebruikssituaties](#voordelen--gebruikssituaties)
8. [Standaarden & Naleving](#standaarden--naleving)
9. [Implementatie Richtlijnen](#implementatie-richtlijnen)

---

## Introductie

De **lvg.open-regels.nl** applicatie biedt woningeigenaren uitgebreide informatie over hun woning, inclusief kadastrale gegevens, energielabels, WOZ-waarden en verduurzamingsadvies. Achter deze gebruiksvriendelijke interface ligt een geavanceerde data-architectuur gebaseerd op **RDF (Resource Description Framework)** en **Linked Data** principes.

Dit document legt de technische basis van het datamodel uit en demonstreert hoe semantic web-technologieën interoperabiliteit, datakwaliteit en naleving van Nederlandse en Europese standaarden mogelijk maken.

---

## Wat is RDF (Linked Data)?

### Definitie

**RDF (Resource Description Framework)** is een W3C-standaard voor het representeren van informatie over bronnen op het web. Het is de basis van het **Semantisch Web** en maakt **Linked Data** mogelijk.

### Kernconcept: Triple Patroon

RDF drukt informatie uit in **subject-predicate-object triples**:

```
Subject → Predicate → Object
```

**Voorbeeld:**
```
Woning → heeft Energielabel → C
Woning → gelegen in → Rotterdam
Woning → heeft WOZ-waarde → € 317.000
```

### Belangrijkste Kenmerken

1. **Machine-leesbaar**: Computers kunnen relaties begrijpen en verwerken
2. **Interoperabel**: Verschillende systemen kunnen data uitwisselen
3. **Uitbreidbaar**: Nieuwe eigenschappen kunnen worden toegevoegd
4. **Gekoppeld**: Bronnen kunnen naar elkaar verwijzen
5. **Standaard**: Gebaseerd op open W3C-standaarden

---

## Wat is een TTL-bestand?

### Definitie

**TTL (Turtle)** staat voor "Terse RDF Triple Language". Het is een voor mensen leesbaar formaat voor het schrijven van RDF-data.

### Voorbeeld

```turtle
@prefix cpsv: <http://purl.org/vocab/cpsv#> .
@prefix dct: <http://purl.org/dc/terms/> .

<https://regels.overheid.nl/properties/lange-hilleweg-73b>
    a cpsv:PublicService ;
    dct:title "Lange Hilleweg 73 B"@nl ;
    dct:description "Woning informatie voor Lange Hilleweg 73 B"@nl .
```

### Waarom TTL?

- **Voor Mensen Leesbaar**: Gemakkelijk te lezen en bewerken
- **Compact**: Beknopter dan XML
- **Commentaar**: Ondersteunt inline documentatie
- **Validatie**: Gemakkelijk om fouten te spotten

---

## Namespaces Begrijpen

### Wat is een Namespace?

Een **namespace** is een verzameling namen (termen, eigenschappen, klassen) geïdentificeerd door een [URI](./URI.md). Het voorkomt naamconflicten.

### Belangrijkste Namespaces in lvg.open-regels.nl

| Prefix | Doel | Standaard |
|--------|------|-----------|
| `cpsv` | Publieke diensten | CPSV-AP 3.0 (EU) |
| `dct` | Metadata (titels, data) | Dublin Core |
| `cv` | Diensteigenschappen | Core Vocabulary (EU) |
| `cprmv` | Regelbeheer | Nederlandse standaard |
| `ronl` | Nederlandse regelgeving | Nederland |
| `schema` | Parameters, waarden | Schema.org |

### Voorbeeld

```turtle
@prefix dct: <http://purl.org/dc/terms/> .
@prefix ronl: <https://regels.overheid.nl/termen/> .

# Nu kunnen we gebruiken: dct:title, ronl:TemporalRule
```

---

## Informatiearchitectuur met RDF

### Gelaagde Architectuur

```
┌─────────────────────────────────────┐
│   Gebruikersinterface               │
│   (React Webapplicatie)             │
└─────────────────────────────────────┘
              ↓
┌─────────────────────────────────────┐
│   Semantische Datalaag (RDF/TTL)    │
└─────────────────────────────────────┘
              ↓
┌─────────────────────────────────────┐
│   Gegevensbronnen                   │
│   (Kadaster, BAG, WOZ, RVO)         │
└─────────────────────────────────────┘
```

### Kernentiteiten

1. **Woning** (cpsv:PublicService)
2. **Kadastrale Informatie**
3. **Energieprestatie**
4. **WOZ-waardering**
5. **Verduurzamingsparameters**

---

## Twee-lagen Architectuur

### Overzicht

De applicatie implementeert een **twee-lagen data-architectuur** die publieke informatie scheidt van gepersonaliseerde data.

```
┌────────────────────┐  ┌────────────────────┐
│ PUBLIEKE DATALAAG  │  │ PRIVÉ DATALAAG     │
│ (Geen login)       │  │ (DigiD vereist)    │
│                    │  │                    │
│ • Woninginfo       │  │ • Energieverbruik  │
│ • WOZ-waarden      │  │ • Persoonlijk adv. │
│ • Energielabel     │  │ • Financieel plan  │
│ • Benchmarks       │  │ • Offerte aanvraag │
└────────────────────┘  └────────────────────┘
```

### Publieke Datalaag (Zonder Authenticatie)

**Beschikbare informatie:**
- Algemene woninginformatie (adres, grootte, bouwjaar)
- Kadastrale identificatie
- Energielabel
- WOZ-waarden (historisch)
- Marktgegevens en benchmarks

**RDF Voorbeeld:**
```turtle
<https://regels.overheid.nl/properties/lange-hilleweg-73b>
    a cpsv:PublicService ;
    dct:title "Lange Hilleweg 73 B"@nl ;
    schema:floorSize "138"^^xsd:decimal ;
    ronl:accessLevel "public" .  # ← Publiek toegankelijk
```

**Gegevensbronnen:**
- Kadaster API
- BAG Register
- RVO Energielabels
- CBS Statistieken

### Privé Datalaag (DigiD Authenticatie Vereist)

**Beschikbare informatie:**
- Persoonlijk energieverbruik (slimme meter)
- Huishouden-specifieke aanbevelingen
- Financiële planningstools
- Subsidie geschiktheid
- Aannemer interacties
- Scenario planning

**RDF Voorbeeld:**
```turtle
<https://regels.overheid.nl/properties/lange-hilleweg-73b/usage/2024-10>
    a ronl:ParameterWaarde ;
    schema:energyConsumption [
        schema:value "180"^^xsd:decimal ;
        schema:unitCode "M3"
    ] ;
    ronl:accessLevel "private" ;  # ← Authenticatie vereist
    ronl:dataOwner <bsn-123456789> .
```

**Gegevensbronnen:**
- Slimme Meter (P1) API
- Inkomensregister
- Gebruikersprofiel
- Aannemersportaal

---

## Voordelen van Granulaire Twee-lagen Aanpak

### 1. Privacy by Design 🔒

**Oplossing:**
```turtle
<resource> ronl:accessLevel "public" .   # Geen authenticatie
<resource> ronl:accessLevel "private" .  # DigiD vereist
```

**Voordelen:**
- Minimale data-blootstelling voor anonieme gebruikers
- Duidelijke toestemmingsgrenzen
- AVG-naleving ingebouwd
- Volledige auditlog

### 2. Data-integratie 🔗

Meerdere overheidssystemen met verschillende datamodellen worden naadloos geïntegreerd:

```
Publieke Bronnen        Privé Bronnen
├─ Kadaster         ├─ Slimme Meter
├─ BAG              ├─ Inkomensregister
├─ RVO              └─ Gebruikersdata
└─ CBS
      ↓                    ↓
   ┌──────────────────────────┐
   │   RDF Knowledge Graph    │
   └──────────────────────────┘
```

### 3. Gepersonaliseerde Scenario's 🎯

**Publiek:** Generieke opties
```turtle
<generic-option>
    cprmv:totalCost "3288.00"^^xsd:decimal ;
    cprmv:annualSavings "640.00"^^xsd:decimal .
```

**Privé:** Berekend op basis van daadwerkelijk verbruik
```turtle
<personal-scenario>
    cprmv:basedOnActualUsage "true"^^xsd:boolean ;
    cprmv:currentAnnualCost "2100.00"^^xsd:decimal ;
    cprmv:adjustedPaybackPeriod "3.2"^^xsd:decimal .
```

### 4. Contextuele Aanbevelingen 💡

**Publiek:** "ISDE subsidie beschikbaar: € 500 - € 2000"

**Privé:** "U komt in aanmerking voor € 1.500 subsidie. Deadline: 31-12-2024"

### 5. Progressieve Gegevensopenbaarmaking 📊

Gebruikers bepalen hoeveel ze delen:
- Niveau 1: Basisauthenticatie
- Niveau 2: Energiegegevens
- Niveau 3: Financiële gegevens  
- Niveau 4: Delen met aannemers

### 6. Auditlog & Naleving 📋

Elke gegevenstoegang wordt gelogd:
```turtle
<access-log-2024-10-20>
    cprmv:accessedBy <user-id> ;
    cprmv:accessTimestamp "2024-10-20T14:30:00Z"^^xsd:dateTime ;
    cprmv:accessPurpose "view-energy-usage" .
```

---

## Voordelen & Gebruikssituaties

### 1. Datakwaliteit & Consistentie

**Probleem:** Verschillende systemen, verschillende termen.

**RDF Oplossing:** Iedereen gebruikt dezelfde URI voor "Rotterdam"

### 2. Interoperabiliteit

**Probleem:** Gemeentelijke data kan niet koppelen met nationale databases.

**RDF Oplossing:** Naadloze koppeling door linked data

### 3. Naleving & Traceerbaarheid

**Probleem:** Welke wetversie is gebruikt?

**RDF Oplossing:**
```turtle
<rule> cprmv:implements "BWBR0002221" ;
       cprmv:implementsVersion "2025-01-01_0" .
```

### 4. Temporeel Gegevensbeheer

WOZ-waarden en energielabels veranderen in de tijd:
```turtle
<woz-2025> ronl:validFrom "2025-01-01"^^xsd:date ;
           ronl:validUntil "2025-12-31"^^xsd:date .
```

### 5. Meertalige Ondersteuning

```turtle
dct:title "Dakisolatie verbeteren"@nl ;
dct:title "Roof Insulation Improvement"@en .
```

---

## Standaarden & Naleving

### Europese Standaarden

- **CPSV-AP 3.0**: Publieke diensten (EU)
- **ELI**: European Legislation Identifier

### Nederlandse Standaarden

- **CPRMV 0.3.0**: Regelbeheer en traceerbaarheid
- **RONL**: Nederlandse regelgeving vocabulaire

### Internationale Standaarden

- **Schema.org**: Gestructureerde data markup
- **Dublin Core**: Metadata (ISO 15836)

### Nalevingsmatrix

| Vereiste | Standaard | Implementatie |
|----------|-----------|---------------|
| Dienstbeschrijving | CPSV-AP 3.0 | ✅ `cpsv:PublicService` |
| Wettelijke basis | CPRMV 0.3.0 | ✅ `cprmv:implements` |
| Wetgeving refs | ELI | ✅ BWB identificatoren |
| Metadata | Dublin Core | ✅ `dct:title` |
| Parameters | Schema.org | ✅ `schema:value` |

---

## Implementatie Richtlijnen

### Stap 1: Definieer Domeinmodel

Identificeer kernentiteiten:
- Woning
- Eigenaar
- Energieprestatie
- WOZ-waardering

### Stap 2: Selecteer Namespaces

```turtle
@prefix cpsv: <http://purl.org/vocab/cpsv#> .
@prefix dct: <http://purl.org/dc/terms/> .
@prefix ronl: <https://regels.overheid.nl/termen/> .
```

### Stap 3: Creëer URI-patronen

```
Woningen:     https://regels.overheid.nl/properties/{id}
Organisaties: https://regels.overheid.nl/organizations/{id}
Parameters:   https://regels.overheid.nl/parameters/{id}
```

### Stap 4: Schrijf TTL-bestanden

```turtle
<https://regels.overheid.nl/properties/lange-hilleweg-73b>
    a cpsv:PublicService ;
    dct:title "Lange Hilleweg 73 B"@nl ;
    dct:identifier "G 3916" .
```

### Stap 5: Valideer Gegevens

- Turtle Validator: http://ttl.summerofcode.be/
- RDF Validator: https://www.w3.org/RDF/Validator/
- SHACL Shapes voor validatieregels

### Stap 6: Query met SPARQL

```sparql
PREFIX dct: <http://purl.org/dc/terms/>

SELECT ?property ?title
WHERE {
  ?property a cpsv:PublicService ;
            dct:title ?title .
  FILTER (LANG(?title) = "nl")
}
```

---

## Best Practices

### 1. Gebruik Gevestigde Vocabulaires

❌ **Niet doen:**
```turtle
:property :hasName "Lange Hilleweg 73 B" .
```

✅ **Wel doen:**
```turtle
dct:title "Lange Hilleweg 73 B"@nl .
```

### 2. Bied Meerdere Talen

```turtle
dct:title "Dakisolatie"@nl ;
dct:title "Roof Insulation"@en .
```

### 3. Voeg Metadata Toe

```turtle
<property>
    dct:title "Woninginformatie"@nl ;
    dct:created "2024-10-20"^^xsd:date ;
    dct:creator <kadaster> .
```

### 4. Versiebeheer

```turtle
<woz-2025>
    ronl:validFrom "2025-01-01"^^xsd:date ;
    dct:replaces <woz-2024> .
```

---

## Compleet Voorbeeld

### Woning in TTL-formaat

```turtle
@prefix cpsv: <http://purl.org/vocab/cpsv#> .
@prefix dct: <http://purl.org/dc/terms/> .
@prefix schema: <http://schema.org/> .
@prefix ronl: <https://regels.overheid.nl/termen/> .
@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .

# Woning
<https://regels.overheid.nl/properties/lange-hilleweg-73b>
    a cpsv:PublicService ;
    dct:title "Lange Hilleweg 73 B"@nl ;
    dct:identifier "G 3916" ;
    schema:address [
        schema:streetAddress "Lange Hilleweg 73 B" ;
        schema:postalCode "3073 BJ" ;
        schema:addressLocality "Rotterdam"
    ] ;
    schema:dateBuilt "1990"^^xsd:gYear ;
    schema:floorSize "138"^^xsd:decimal ;
    ronl:accessLevel "public" .

# WOZ-waarde 2025
<https://regels.overheid.nl/properties/lange-hilleweg-73b/woz-2025>
    a ronl:ParameterWaarde ;
    schema:value "317000"^^xsd:decimal ;
    schema:unitCode "EUR" ;
    ronl:validFrom "2025-01-01"^^xsd:date ;
    ronl:accessLevel "public" .

# Energielabel
<https://regels.overheid.nl/properties/lange-hilleweg-73b/energy-label>
    schema:value "C" ;
    ronl:validFrom "2023-01-15"^^xsd:date ;
    ronl:validUntil "2033-01-14"^^xsd:date ;
    ronl:accessLevel "public" .

# Privé: Energieverbruik
<https://regels.overheid.nl/properties/lange-hilleweg-73b/usage/2024-10>
    a ronl:ParameterWaarde ;
    schema:energyConsumption [
        schema:value "180"^^xsd:decimal ;
        schema:unitCode "M3"
    ] ;
    ronl:validFrom "2024-10-01"^^xsd:date ;
    ronl:accessLevel "private" ;
    ronl:dataOwner <bsn-123456789> .
```

---

## SPARQL Query Voorbeelden

### WOZ Historische Gegevens

```sparql
PREFIX ronl: <https://regels.overheid.nl/termen/>
PREFIX schema: <http://schema.org/>

SELECT ?value ?validFrom
WHERE {
  ?woz a ronl:ParameterWaarde ;
       schema:value ?value ;
       schema:unitCode "EUR" ;
       ronl:validFrom ?validFrom .
  
  FILTER (CONTAINS(STR(?woz), "lange-hilleweg-73b/woz"))
}
ORDER BY DESC(?validFrom)
```

### Isolatie-opties met ROI

```sparql
PREFIX ronl: <https://regels.overheid.nl/termen/>
PREFIX cprmv: <https://cprmv.open-regels.nl/0.3.0/>

SELECT ?option ?totalCost ?annualSavings ?paybackPeriod
WHERE {
  ?option a ronl:ParameterWaarde ;
          cprmv:totalCost ?totalCost ;
          cprmv:annualSavings ?annualSavings ;
          cprmv:paybackPeriod ?paybackPeriod .
  
  FILTER (CONTAINS(STR(?option), "roof-insulation"))
}
ORDER BY ?paybackPeriod
```

---

## Tools & Bronnen

### RDF Editors
- **Protégé**: Ontologie ontwikkeling
- **VS Code + Turtle**: Code ontwikkeling

### Validators
- Turtle Validator: http://ttl.summerofcode.be/
- RDF Validator: https://www.w3.org/RDF/Validator/

### Triple Stores
- Apache Jena (open source)
- GraphDB (commercieel)
- Virtuoso (open source)

---

## Woordenlijst

| Term | Definitie |
|------|-----------|
| **RDF** | Resource Description Framework - W3C-standaard |
| **TTL** | Turtle - voor mensen leesbaar RDF-formaat |
| **Triple** | Subject-Predicate-Object verklaring |
| **URI** | Uniform Resource Identifier |
| **Namespace** | Verzameling termen met URI-prefix |
| **SPARQL** | Query-taal voor RDF-gegevens |
| **Linked Data** | Gekoppelde gestructureerde data |

---

## Referenties

### W3C Standaarden
- RDF 1.1: https://www.w3.org/TR/rdf11-concepts/
- Turtle: https://www.w3.org/TR/turtle/
- SPARQL: https://www.w3.org/TR/sparql11-query/

### Europese Standaarden
- CPSV-AP: https://semiceu.github.io/CPSV-AP/
- ELI: http://data.europa.eu/eli/

### Nederlandse Standaarden
- CPRMV: https://cprmv.open-regels.nl/
- RONL: https://regels.overheid.nl/termen/

---

**Document Versie:** 1.0  
**Laatst Bijgewerkt:** 20 oktober 2025  
**Auteurs:** Open Regels Ontwikkelteam  
**Licentie:** CC BY 4.0

---

*Deze managementsamenvatting biedt een overzicht van RDF, Linked Data, en hun toepassing in het lvg.open-regels.nl woninginformatie dashboard, met focus op de twee-lagen architectuur voor optimale privacy en personalisatie.*