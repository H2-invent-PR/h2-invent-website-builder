// Branchenseiten unter /branchen/<slug>/. Aussagen nur aus belegten Quellen: Lösungsseiten dieser Website,
// Blog und meetling.de/loesungen. Keine Zusagen zu Zertifizierungen, die nicht vorliegen.
import type { Question } from "./questions";

export type Industry = {
  slug: string;
  name: string;
  /** Seitentitel, ohne "– H2 invent" */
  title: string;
  description: string;
  /** Text der Kachel auf der Startseite und in der Übersicht */
  teaser: string;
  heroTitle: string;
  lead: string;
  image: {
    name: string;
    alt: string;
    /** Bildausschnitt (CSS object-position), Standard ist die Mitte */
    position?: string;
    /** Zweites, kleines Bild unten links im Hauptbild */
    inset?: { name: string; alt: string };
  };
  needsTitle: string;
  needs: [string, string][];
  solutionsTitle: string;
  solutions: { name: string; text: string; href: string }[];
  details: { title: string; text: string[] }[];
  /** Kunden aus dieser Branche, wie auf der Startseite genannt */
  references?: string;
  questions: Question[];
  closing: { title: string; text: string };
};

export const INDUSTRIES: Industry[] = [
  {
    slug: "behoerden",
    name: "Behörden und Ministerien",
    title: "Sichere Kommunikation für Behörden und Ministerien",
    description:
      "Videokonferenz, Chat und Dateiaustausch für Behörden: Open Source, in deutschen Rechenzentren, bei VS-Cloud-Partnern oder On-Premise, auch air-gapped.",
    teaser: "Betrieb nach BSI-Vorgaben, auf Wunsch On-Premise.",
    heroTitle: "Behörden und Ministerien: vertraulich kommunizieren, souverän bleiben",
    lead: "Wir entwickeln und betreiben Videokonferenz, Chat und Dateiaustausch für Behörden mit hohem Schutzbedarf, auf Wunsch vollständig in Ihrem eigenen Rechenzentrum.",
    image: {
      name: "berlin-reichstag",
      alt: "Beleuchtetes Reichstagsgebäude an der Spree in Berlin bei Nacht",
      inset: {
        name: "videokonferenz-team",
        alt: "Team spricht in einer Videokonferenz mit einem Kollegen am Bildschirm",
      },
    },
    needsTitle: "Was für Behörden zählt",
    needs: [
      ["Datenhoheit", "Ihre Daten liegen in deutschen Rechenzentren oder bei Ihnen, nicht bei US-Anbietern."],
      ["Gehärtete Plattform", "Betrieb auf Hardened Kubernetes mit Richtlinien nach BSI-Grundschutz."],
      ["Auch ohne Internet", "Die Plattform läuft auf Wunsch air-gapped in physisch getrennten Netzen."],
      ["Prüfbarer Quellcode", "Open Source statt Blackbox: Sie können nachvollziehen, was die Software tut."],
      ["Bestehende Konten", "Anmeldung über Keycloak mit LDAP, OpenID Connect oder SAML."],
      ["Geregelter Zugang", "Lobby, Rechte je Teilnehmenden und Telefoneinwahl mit PIN."],
    ],
    solutionsTitle: "Lösungen für Behörden",
    solutions: [
      {
        name: "Meetling Suite",
        text: "Videokonferenz, Chat, Dateiaustausch und Telefonie auf einer Plattform.",
        href: "/loesungen/meetling/",
      },
      {
        name: "Hardened Kubernetes",
        text: "Gehärtete Basis auf RKE2, On-Premise oder als VS-konforme Cloud.",
        href: "/loesungen/hardened-kubernetes/",
      },
      {
        name: "Element Messenger",
        text: "Ende-zu-Ende-verschlüsselter Chat auf Ihrem eigenen Matrix-Server.",
        href: "/loesungen/element-messenger/",
      },
      { name: "Keycloak", text: "Zentrale Benutzerverwaltung mit Single Sign-on.", href: "/loesungen/keycloak/" },
    ],
    details: [
      {
        title: "Drei Wege für den Betrieb",
        text: [
          "Sie nutzen Meetling als SaaS aus der H2 invent Cloud, bei unseren Partnern für VS-Clouds in deutschen Rechenzentren oder On-Premise in Ihrem Haus. Beim Betrieb in Ihrem Rechenzentrum übernehmen wir auf Wunsch die Betreuung.",
        ],
      },
      {
        title: "Verschlusssachen und VS-NfD",
        text: [
          "Seit 2019 arbeiten wir für Kunden mit Anforderungen an den Geheimschutz. Für VS-NfD betrachten wir den gesamten Informationsverbund mit Ihnen: Eine Anwendung allein ersetzt nicht die erforderliche Freigabe der VS-IT.",
        ],
      },
    ],
    questions: [
      {
        q: "Welche Videokonferenz eignet sich für Behörden?",
        a: "Eine Lösung, bei der Sie Betriebsort und Daten kontrollieren. Meetling ist Open Source, unterstützt Ende-zu-Ende-Verschlüsselung und läuft in deutschen Rechenzentren oder On-Premise bei Ihnen.",
      },
      {
        q: "Kann eine Behörde Meetling im eigenen Rechenzentrum betreiben?",
        a: "Ja. Meetling läuft On-Premise auf Hardened Kubernetes, auf Wunsch air-gapped ohne Verbindung ins Internet. Wir unterstützen Installation, Wartung und Betrieb.",
      },
      {
        q: "Reicht Meetling allein für VS-NfD aus?",
        a: "Nein. Für die Verarbeitung von VS-NfD muss der gesamte Informationsverbund betrachtet und die VS-IT freigegeben werden. Wir beraten Sie, wie Meetling in Ihre Umgebung passt.",
      },
      {
        q: "Lassen sich bestehende Benutzerkonten weiter nutzen?",
        a: "Ja. Keycloak bindet Ihre Verzeichnisse per LDAP an und stellt die Anmeldung über OpenID Connect und SAML bereit.",
      },
    ],
    closing: {
      title: "Sprechen wir über Ihre Anforderungen",
      text: "Wir klären mit Ihnen Schutzbedarf, Betriebsort und Anbindung an Ihre Systeme.",
    },
  },
  {
    slug: "kommunen",
    name: "Kommunen",
    title: "Digitale Lösungen für Kommunen: Videokonferenz und SKiB",
    description:
      "Für Städte, Gemeinden und Landkreise: Videokonferenzen mit Meetling, Schulkindbetreuung mit SKiB, Chat und Dateien, gehostet in deutschen Rechenzentren.",
    teaser: "Videokonferenz für Rat und Verwaltung, Bürgergespräche.",
    heroTitle: "Kommunen: Verwaltung, Rat und Bürger sicher verbinden",
    lead: "Städte, Gemeinden und Landkreise führen mit uns Videokonferenzen und organisieren die Schulkindbetreuung digital, mit Daten in deutschen Rechenzentren.",
    image: {
      name: "hero-besprechung",
      alt: "Besprechung am Tisch, ein Teilnehmer ist per Video auf dem Laptop zugeschaltet",
    },
    needsTitle: "Was Kommunen brauchen",
    needs: [
      ["Gespräche mit Bürgern", "Gäste treten im Browser oder per Telefon bei, ohne Installation und ohne Konto."],
      ["Rat und Verwaltung", "Konferenzen planen, einladen und Termine abstimmen in einem Werkzeug."],
      ["Betreuung organisieren", "Eltern melden Kinder online an, Träger verwalten Plätze und Rechnungen."],
      ["Datenschutz", "Hosting in deutschen Rechenzentren oder in der eigenen IT, DSGVO-konform."],
      ["Eigenes Erscheinungsbild", "Farben, Logo und eine eigene Adresse für Ihre Kommune."],
      ["Regional ansprechbar", "Ein Partner aus Lörrach mit kurzen Wegen und festen Ansprechpartnern."],
    ],
    solutionsTitle: "Lösungen für Kommunen",
    solutions: [
      {
        name: "Meetling Suite",
        text: "Videokonferenz für Verwaltung, Gremien und Bürgergespräche.",
        href: "/loesungen/meetling/",
      },
      {
        name: "Unsere Schulkindbetreuung (SKiB)",
        text: "Online-Anmeldung, Verwaltung, Ranzenpost und Abrechnung der Ganztagsbetreuung.",
        href: "/loesungen/skib/",
      },
      {
        name: "Nextcloud",
        text: "Dokumente in der Verwaltung gemeinsam bearbeiten und sicher teilen.",
        href: "/loesungen/nextcloud/",
      },
      { name: "Keycloak", text: "Eine Anmeldung für alle Fachanwendungen.", href: "/loesungen/keycloak/" },
    ],
    details: [
      {
        title: "Videokonferenz im Rathaus",
        text: [
          "Mitarbeitende planen Konferenzen und Terminumfragen direkt in Meetling. Wer keinen Internetzugang hat, wählt sich per Telefon mit PIN ein. Die Lobby lässt Gäste erst ein, wenn das Gespräch beginnt.",
        ],
      },
      {
        title: "Schulkindbetreuung ohne Papier",
        text: [
          "SKiB begleitet den ganzen Ablauf: von der Online-Anmeldung über Betreuungszeiten und Anwesenheitslisten bis zu Rechnung und SEPA-Lastschrift. Städte und freie Träger arbeiten in derselben Anwendung, jeweils mit eigenen Rechten.",
        ],
      },
    ],
    references:
      "Zu unseren Kunden gehören der Landkreis Calw, die Stadt Baden-Baden und die Stadt Rastatt. In der Stadt Lörrach melden Eltern ihre Kinder online zur Schulkindbetreuung an.",
    questions: [
      {
        q: "Wie nehmen Bürgerinnen und Bürger an einer Videokonferenz teil?",
        a: "Sie öffnen den Einladungslink im Browser und treten bei. Eine Installation ist nicht nötig. Alternativ ist die Einwahl per Telefon möglich.",
      },
      {
        q: "Wie digitalisiert eine Kommune die Schulkindbetreuung?",
        a: "Mit SKiB melden Eltern ihre Kinder online an. Stadt und Träger verwalten Schuljahre, Betreuungszeiten, Kommunikation und Abrechnung an einer Stelle.",
      },
      {
        q: "Wo liegen die Daten der Kommune?",
        a: "In deutschen Rechenzentren. Meetling kann zusätzlich in der eigenen IT der Kommune betrieben werden.",
      },
      {
        q: "Können mehrere Träger mit SKiB arbeiten?",
        a: "Ja. Jede Organisation verwaltet ihre Betreuung selbst. Rechte lassen sich auf Ebene der Stadt und der Organisation vergeben.",
      },
    ],
    closing: {
      title: "Digital in Ihrer Kommune starten",
      text: "Wir zeigen Ihnen Meetling und SKiB und besprechen, wie die Einführung bei Ihnen abläuft.",
    },
  },
  {
    slug: "bildung",
    name: "Bildung",
    title: "Lösungen für Schulen, Hochschulen und Ganztagsbetreuung",
    description:
      "Videokonferenz, Matrix-Chat und digitale Ganztagsbetreuung für Schulen, Hochschulen und Träger: datenschutzkonform, Open Source und in Deutschland gehostet.",
    teaser: "Ganztagsbetreuung, Videokonferenz und Chat für Schulen und Hochschulen.",
    heroTitle: "Bildung: lernen, lehren und betreuen mit eigener Datenhoheit",
    lead: "Schulen, Hochschulen und Träger der Ganztagsbetreuung nutzen unsere Open-Source-Lösungen für Unterricht, Austausch und Verwaltung.",
    image: { name: "basteln", alt: "Kinderhände malen mit Filzstiften auf Papier und Steinen" },
    needsTitle: "Was Bildungseinrichtungen brauchen",
    needs: [
      ["Schutz für Schülerdaten", "Hosting in deutschen Rechenzentren und DSGVO-konforme Verarbeitung."],
      ["Große Runden", "Über 500 Teilnehmende je Konferenz und ein Webinar-Modus für Vorlesungen."],
      ["Gemeinsam arbeiten", "Whiteboard und Notizen, die alle während der Konferenz bearbeiten."],
      ["Einfacher Zugang", "Beitritt im Browser, ohne Software auf jedem Gerät zu installieren."],
      ["Bestehende Anmeldung", "Anbindung an Ihre Benutzerverwaltung über LDAP, OpenID Connect oder SAML."],
      ["Betreuung im Ganztag", "Anmeldung, Zeiten, Kommunikation und Abrechnung in einer Anwendung."],
    ],
    solutionsTitle: "Lösungen für Bildungseinrichtungen",
    solutions: [
      {
        name: "Unsere Schulkindbetreuung (SKiB)",
        text: "Digitale Verwaltung der Schulkind- und Ganztagsbetreuung.",
        href: "/loesungen/skib/",
      },
      {
        name: "Meetling Suite",
        text: "Videokonferenz für Unterricht, Vorlesung und Elterngespräch.",
        href: "/loesungen/meetling/",
      },
      {
        name: "Element Messenger",
        text: "Matrix-Chat, wie ihn viele Hochschulen in Deutschland einsetzen.",
        href: "/loesungen/element-messenger/",
      },
      { name: "Nextcloud", text: "Dateien teilen und Dokumente gemeinsam bearbeiten.", href: "/loesungen/nextcloud/" },
    ],
    details: [
      {
        title: "Videokonferenz für Schule und Hochschule",
        text: [
          "Rechte legen Lehrende schon beim Einladen fest. Während der Konferenz verwalten sie Mikrofone, Kameras und Präsentierende. Mit Whiteboard und Notizen arbeiten alle gemeinsam an einem Thema.",
        ],
      },
      {
        title: "Ganztagsbetreuung digital verwalten",
        text: [
          "SKiB nimmt Schulen, Städten und Trägern die Papierarbeit ab. Eltern melden ihre Kinder mobil an, auch in mehreren Sprachen, und erhalten Neuigkeiten über die Ranzenpost.",
        ],
      },
    ],
    references: "In der Stadt Lörrach melden Eltern ihre Kinder mit SKiB online zur Schulkindbetreuung an.",
    questions: [
      {
        q: "Welche Videokonferenz ist für Schulen datenschutzkonform?",
        a: "Meetling lässt sich datenschutzkonform nach DSGVO einsetzen: Es wird in deutschen Rechenzentren oder auf eigenen Servern betrieben und ist Open Source.",
      },
      {
        q: "Wie viele Personen passen in eine Online-Vorlesung?",
        a: "Über 500 Teilnehmende je Konferenz. Für Vorlesungen gibt es einen Webinar-Modus, in dem nur Präsentierende sprechen.",
      },
      {
        q: "Welchen Chat nutzen Hochschulen?",
        a: "Viele Hochschulen und Universitäten in Deutschland setzen auf Matrix und den Element Messenger, weil sie den Server selbst betreiben können.",
      },
      {
        q: "Wie melden Eltern ihr Kind zur Ganztagsbetreuung an?",
        a: "Mit SKiB online, auch am Smartphone. Mehrere Kinder lassen sich in einem Schritt anmelden, die Übersicht gibt es als PDF.",
      },
    ],
    closing: {
      title: "Was brauchen Sie für Unterricht und Betreuung?",
      text: "Wir beraten Schulen, Hochschulen und Träger zu Einführung, Betrieb und Anbindung.",
    },
  },
  {
    slug: "gesundheitswesen",
    name: "Gesundheitswesen",
    title: "Sichere Kommunikation im Gesundheitswesen",
    description:
      "Vertrauliche Videokonferenz, verschlüsselter Chat und Dateiaustausch für Kliniken, Praxen und Verbände: Open Source, in Deutschland gehostet oder On-Premise.",
    teaser: "Vertrauliche Besprechungen und Dateiaustausch.",
    heroTitle: "Gesundheitswesen: vertraulich besprechen, sicher austauschen",
    lead: "Gesundheitsdaten gehören zu den sensibelsten Daten überhaupt. Mit unseren Lösungen behalten Kliniken, Praxen und Verbände die Kontrolle über ihre Kommunikation.",
    image: {
      name: "videokonferenz-klinik",
      alt: "Arzt im weißen Kittel in einer Videokonferenz am Laptop",
      position: "55% 50%",
    },
    needsTitle: "Was im Gesundheitswesen zählt",
    needs: [
      ["Vertraulichkeit", "Ende-zu-Ende-Verschlüsselung für Konferenzen und Chat."],
      ["Kontrolle über Daten", "Betrieb in deutschen Rechenzentren oder im eigenen Haus."],
      ["Sicherer Dateiaustausch", "Dokumente während der Konferenz vertraulich teilen, mit Secure-Document-Share."],
      ["Zugriff nach Rolle", "Zentrale Anmeldung und Rechte über Keycloak, mit zweitem Faktor."],
      ["Einfach erreichbar", "Beitritt im Browser oder per Telefon mit PIN."],
      ["Offener Standard", "Chat auf Basis von Matrix, dem Protokoll hinter dem TI-Messenger."],
    ],
    solutionsTitle: "Lösungen für das Gesundheitswesen",
    solutions: [
      {
        name: "Meetling Suite",
        text: "Videokonferenz für Fallbesprechungen, Verwaltung und Verbundpartner.",
        href: "/loesungen/meetling/",
      },
      {
        name: "Element Messenger",
        text: "Verschlüsselter Chat auf Ihrem eigenen Server statt privater Messenger.",
        href: "/loesungen/element-messenger/",
      },
      {
        name: "Nextcloud",
        text: "Dokumente intern und mit Partnern sicher austauschen.",
        href: "/loesungen/nextcloud/",
      },
      { name: "Keycloak", text: "Single Sign-on und Multi-Faktor-Anmeldung.", href: "/loesungen/keycloak/" },
    ],
    details: [
      {
        title: "Besprechungen über Standorte hinweg",
        text: [
          "Teams an mehreren Standorten treffen sich in der Videokonferenz, zeigen Unterlagen per Bildschirmfreigabe und teilen Dokumente vertraulich. Nichts davon muss über einen Anbieter außerhalb Europas laufen.",
        ],
      },
      {
        title: "Verschlüsselung bewusst einsetzen",
        text: [
          "Für besonders vertrauliche Runden schalten Sie die Ende-zu-Ende-Verschlüsselung ein. Telefoneinwahl, Aufnahme und Transkription sind in diesen Konferenzen nicht verfügbar, weil sie Zugriff auf den Ton bräuchten.",
        ],
      },
    ],
    questions: [
      {
        q: "Wie kommunizieren Kliniken und Praxen datenschutzkonform?",
        a: "Mit Anwendungen, bei denen Betriebsort und Zugriff geregelt sind. Meetling, Element und Nextcloud laufen in deutschen Rechenzentren oder auf eigenen Servern.",
      },
      {
        q: "Gibt es eine Alternative zu WhatsApp für medizinische Teams?",
        a: "Ja. Der Element Messenger bietet Ende-zu-Ende-verschlüsselten Chat über Ihren eigenen Matrix-Server. Sie entscheiden, wer Zugang hat.",
      },
      {
        q: "Lassen sich Dokumente während einer Videokonferenz teilen?",
        a: "Ja. Mit Secure-Document-Share teilen Sie Dokumente in Meetling vertraulich, ohne sie per E-Mail zu verschicken.",
      },
    ],
    closing: {
      title: "Vertrauliche Kommunikation für Ihre Einrichtung",
      text: "Wir besprechen mit Ihnen Schutzbedarf, Betrieb und Einführung.",
    },
  },
  {
    slug: "industrie-mittelstand",
    name: "Industrie und Mittelstand",
    title: "Souveräne IT für Industrie und Mittelstand",
    description:
      "Alternative zu US-Clouddiensten für Industrie und Mittelstand: Videokonferenz, Chat, Dateien und Single Sign-on aus Open Source, als SaaS oder On-Premise.",
    teaser: "Souveräne Alternative zu US-Clouddiensten.",
    heroTitle: "Industrie und Mittelstand: unabhängig von US-Clouddiensten",
    lead: "Konstruktionsdaten, Verträge und Strategie bleiben im Unternehmen. Wir bauen Ihnen eine Umgebung für Kommunikation und Zusammenarbeit aus bewährter Open-Source-Software.",
    image: { name: "workshop", alt: "Team bespricht Notizzettel an einer Wand" },
    needsTitle: "Was Unternehmen von uns bekommen",
    needs: [
      ["Unabhängigkeit", "Kein Vendor-Lock-in: offene Standards und offene Lizenzen."],
      ["Geschützte Informationen", "Betrieb in deutschen Rechenzentren, hybrid oder im eigenen Haus."],
      ["Passt in den Alltag", "Outlook-Plugin, Kalenderanbindung und Beitritt im Browser."],
      ["Eine Anmeldung", "Single Sign-on für alle Anwendungen, angebunden an Ihre Windows-Domäne."],
      ["Schrittweise einführen", "Mit der Videokonferenz starten, Chat und Dateien später ergänzen."],
      ["Betrieb aus einer Hand", "Planung, Einrichtung, Wartung und Helpdesk durch unser Team."],
    ],
    solutionsTitle: "Lösungen für Unternehmen",
    solutions: [
      {
        name: "Meetling Suite",
        text: "Videokonferenz, Chat, Dateien und Telefonie als Alternative zu Teams und Zoom.",
        href: "/loesungen/meetling/",
      },
      {
        name: "Nextcloud",
        text: "Dokumentenspeicher und Office ohne US-Hyperscaler.",
        href: "/loesungen/nextcloud/",
      },
      {
        name: "Keycloak",
        text: "Zentrale Benutzerverwaltung für alle Anwendungen.",
        href: "/loesungen/keycloak/",
      },
      {
        name: "Hardened Kubernetes",
        text: "Gehärtete Plattform für eigene Dienste, auch ohne Internet.",
        href: "/loesungen/hardened-kubernetes/",
      },
    ],
    details: [
      {
        title: "Weg von einzelnen Cloud-Verträgen",
        text: [
          "Statt vieler Einzellösungen nutzen Sie eine abgestimmte Umgebung für Besprechung, Chat und Dokumente. Sie bestimmen den Betriebsort und können Bausteine austauschen, ohne alles neu aufzubauen.",
        ],
      },
      {
        title: "Für hohe Sicherheitsanforderungen",
        text: [
          "Unsere Kunden kommen aus dem großen Mittelstand und der Rüstungsindustrie. In diesem Umfeld sind Sicherheit, Nachvollziehbarkeit und Datenhoheit keine verhandelbaren Punkte.",
        ],
      },
    ],
    references: "Zu unseren Kunden gehören secunet und die Höchster Pensionskasse.",
    questions: [
      {
        q: "Was ist eine europäische Alternative zu Microsoft Teams?",
        a: "Die Meetling Suite verbindet Videokonferenz, Chat, Dateiaustausch und Telefonie. Sie wird in Lörrach entwickelt, ist Open Source und läuft in deutschen Rechenzentren oder bei Ihnen.",
      },
      {
        q: "Lohnt sich Open Source für den Mittelstand?",
        a: "Open Source verringert die Bindung an einzelne Hersteller, und der Quellcode ist prüfbar. Einrichtung, Wartung und Support übernehmen wir, damit Sie kein eigenes Spezialteam aufbauen müssen.",
      },
      {
        q: "Können wir mit einer Anwendung anfangen?",
        a: "Ja. Viele Bausteine lassen sich einzeln einführen, zum Beispiel zuerst die Videokonferenz oder Single Sign-on mit Keycloak.",
      },
      {
        q: "Funktioniert die Anbindung an Outlook?",
        a: "Ja. Für Meetling gibt es ein Outlook-Plugin, mit dem Sie Konferenzen direkt aus dem Kalender planen.",
      },
    ],
    closing: {
      title: "Ihr Weg zu souveräner IT",
      text: "Wir sehen uns Ihre heutige Umgebung an und schlagen einen Einstieg vor, der zu Ihnen passt.",
    },
  },
];

export const industry = (slug: string) => INDUSTRIES.find((i) => i.slug === slug);
export const industryPath = (slug: string) => `/branchen/${slug}/`;
