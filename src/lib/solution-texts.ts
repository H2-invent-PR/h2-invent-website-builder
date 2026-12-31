// Ausführliche Texte der Lösungsseiten: Abschnitte, Fragen und Antworten, verwandte Seiten.
// Inhalte der bisherigen Website h2-invent.com (Produkte, Dienstleistungen), sprachlich überarbeitet.
// Sie tragen die Suchbegriffe, über die die bisherigen Seiten gefunden wurden. Beim Kürzen
// tests/export/bisherige-website.test.ts beachten.
import type { Question } from "./questions";

export type SolutionText = {
  /** Fließtext mit Zwischenüberschriften, nach dem Highlight-Block */
  details?: { title: string; sections: { title: string; text: string[] }[] };
  questions?: Question[];
  /** Verwandte Seiten und Beiträge (interne Verlinkung) */
  related?: { label: string; href: string }[];
};

export const SOLUTION_TEXTS: Record<string, SolutionText> = {
  "jitsi-admin": {
    related: [
      { label: "Meetling Suite: sichere Videokonferenz als Gesamtlösung", href: "/loesungen/meetling/" },
      { label: "Keycloak: Single Sign-on für Ihre Konferenzen", href: "/loesungen/keycloak/" },
      { label: "Jitsi Meet Load Test mit Docker und JWT", href: "/blog/jitsi-meet-torture-load-test/" },
    ],
  },
  skib: {
    details: {
      title: "Digitale Verwaltung der Schulkindbetreuung",
      sections: [
        {
          title: "Online-Anmeldung für Eltern",
          text: [
            "Eltern melden ihre Kinder schnell und unkompliziert online an, auch unterwegs mit dem Smartphone. Mehrere Kinder lassen sich in einem Schritt anmelden, die Übersicht der Anmeldung gibt es als PDF.",
            "Die Plattform ist in mehreren Sprachen verfügbar. Das vermeidet Verständigungsprobleme schon bei der Anmeldung.",
          ],
        },
        {
          title: "Flexibel für Städte und Träger",
          text: [
            "Städte verwalten Schuljahre, Betreuungszeiten, Vertragsbedingungen und Organisationen zentral. Träger der Schulkindbetreuung nehmen Änderungen selbstständig vor, passen Betreuungszeiten an und exportieren Anwesenheitslisten.",
            "Farben und Logo richten sich nach der Stadt, so erkennen Eltern ihre Kommune wieder.",
          ],
        },
        {
          title: "Kommunikation über die Ranzenpost",
          text: [
            "Mit der E-Mail-Funktion „Ranzenpost“ informieren Städte und Träger Eltern über Neuigkeiten und Maßnahmen in der Betreuung. Eigene Verteilerlisten sorgen dafür, dass jede Nachricht die richtigen Familien erreicht.",
          ],
        },
        {
          title: "Rechnungsstellung und SEPA-Lastschrift",
          text: [
            "SKiB erstellt Rechnungen automatisch, verschickt sie per E-Mail oder stellt sie zum Herunterladen bereit. SEPA-Lastschriften exportieren Sie als XML- oder Excel-Datei.",
          ],
        },
        {
          title: "Rechte- und Rollenkonzept",
          text: [
            "Mitarbeitende erhalten je nach Funktion unterschiedliche Rechte. So haben nur befugte Personen Zugriff auf sensible Daten. Rechte vergeben Sie auf Ebene der Stadt oder der einzelnen Organisation.",
          ],
        },
        {
          title: "Datensicherheit nach DSGVO",
          text: [
            "SKiB ist DSGVO-konform, nutzt SSL-Verschlüsselung und unterstützt die 2-Faktor-Authentifizierung. Alle Daten werden in deutschen Rechenzentren gespeichert, die Entwicklung folgt den Sicherheitsstandards von OWASP.",
          ],
        },
      ],
    },
    questions: [
      {
        q: "Was ist SKiB?",
        a: "SKiB (Unsere Schulkindbetreuung) ist eine Verwaltungsplattform für die offene Ganztagsbetreuung und Schulkindbetreuung. Eltern melden ihre Kinder online an, Städte und Träger verwalten Plätze, Zeiten, Kommunikation und Rechnungen.",
      },
      {
        q: "Für wen ist SKiB geeignet?",
        a: "Für Städte und Gemeinden, schulische Träger und Betreuungseinrichtungen, die Schulkindbetreuung oder Ganztagsbetreuung organisieren.",
      },
      {
        q: "Können Eltern mehrere Kinder gleichzeitig anmelden?",
        a: "Ja. Mehrere Kinder lassen sich in einem Schritt anmelden, auch mobil über das Smartphone. Eine Übersicht der Anmeldung wird als PDF erstellt.",
      },
      {
        q: "Ist SKiB DSGVO-konform?",
        a: "Ja. SKiB verschlüsselt die Verbindung, unterstützt 2-Faktor-Authentifizierung, trennt Zugriffe über Rechte und Rollen und speichert alle Daten in deutschen Rechenzentren.",
      },
      {
        q: "Wie rechnet SKiB die Betreuung ab?",
        a: "SKiB erstellt Rechnungen automatisch und verschickt sie per E-Mail oder stellt sie zum Herunterladen bereit. SEPA-Lastschriften werden als XML- oder Excel-Datei exportiert.",
      },
    ],
    related: [
      { label: "Meetling Suite: Videokonferenz für Kommunen", href: "/loesungen/meetling/" },
      { label: "Über H2 invent", href: "/ueber-uns/" },
    ],
  },
  "element-messenger": {
    details: {
      title: "Der Matrix-Chat für Unternehmen und Behörden",
      sections: [
        {
          title: "Gezielt kommunizieren statt Rundmails",
          text: [
            "Mit dem Element Messenger kommunizieren Sie gezielt und effektiv mit Ihren Mitarbeitenden, ohne ausufernde Rundmails. Sie bieten ihnen eine sichere und professionelle Alternative zu E-Mail und anderen Chat-Lösungen.",
            "Weil Sie Ihren eigenen Server betreiben, behalten Sie die Datenhoheit, erfüllen die DSGVO und können wichtige Prozesse jederzeit dokumentieren und abrufen.",
          ],
        },
        {
          title: "Unabhängig durch das Matrix-Protokoll",
          text: [
            "Element basiert auf dem Matrix-Protokoll, einem offenen Standard, der weltweit weiterentwickelt wird. Die Open-Source-Anwendung ist an keinen bestimmten Betreiber gebunden und damit langfristig verlässlich.",
          ],
        },
        {
          title: "Installation, Hosting und Betrieb",
          text: [
            "Ein Matrix-System besteht aus mehreren Komponenten, die aufeinander abgestimmt sein müssen. Wir bereiten es für Sie auf einem dedizierten Server auf: Installation und Inbetriebnahme, Server-Management, auf Wunsch mit Hosting, sowie individuelle Anpassungen und Konfigurationen.",
          ],
        },
        {
          title: "Matrix an Hochschulen und in der Verwaltung",
          text: [
            "Viele Hochschulen und Universitäten in Deutschland setzen auf Matrix-Server und den Element Chat, weil sie hohe Anforderungen an Datenhaltung und Datensicherheit haben.",
            "Auch der BwMessenger der Bundeswehr, der BundesMessenger für die öffentliche Verwaltung und der TI-Messenger im Gesundheitswesen bauen auf Matrix auf.",
          ],
        },
      ],
    },
    questions: [
      {
        q: "Was ist der Element Matrix Chat?",
        a: "Eine Chat-Lösung aus zwei Teilen: Matrix ist das offene Protokoll im Hintergrund, Element die Benutzeroberfläche, mit der Anwender schreiben. Der Chat ist Ende-zu-Ende-verschlüsselt und unabhängig von einem Anbieter. Als Betreiber behalten Sie die Datenhoheit.",
      },
      {
        q: "Ist Element eine Alternative zu Microsoft Teams?",
        a: "Ja, für Chat und Zusammenarbeit in Räumen. Element funktioniert unabhängig vom Betriebssystem, und alle Daten laufen über Ihren eigenen Server. Für Videokonferenzen ergänzen Sie Element mit Meetling.",
      },
      {
        q: "Ist Element eine Alternative zu Slack und WhatsApp Business?",
        a: "Ja. Bei Element entscheiden nur Sie über den Zugriff auf Ihre Daten. Gegenüber Chat-Lösungen von Anbietern außerhalb Europas ist das ein klarer Vorteil für den Datenschutz.",
      },
      {
        q: "Für wen ist der Element Messenger geeignet?",
        a: "Für Organisationen, die besonders hohen rechtlichen Anforderungen unterliegen: Behörden, Verwaltungen, Universitäten sowie mittelständische Unternehmen, die Wert auf Datenschutz und verschlüsselte Kommunikation legen.",
      },
      {
        q: "Ist der Element Messenger DSGVO-konform?",
        a: "Mit einem eigenen Matrix-Server betreiben Sie Element DSGVO-konform: Die Daten liegen auf Ihrem Server oder bei uns in Deutschland, und die Nachrichten sind Ende-zu-Ende-verschlüsselt.",
      },
      {
        q: "Was brauche ich für einen eigenen Matrix-Server?",
        a: "Ein Matrix-System besteht aus mehreren Diensten:",
        list: [
          "Matrix Synapse mit PostgreSQL-Datenbank als zentrale Anwendung für den Chat",
          "Matrix Sydent für die Suche nach Benutzern, Adressen und Kontaktdaten",
          "Element Web Client als Oberfläche im Browser",
        ],
      },
    ],
    related: [
      { label: "FAQ zu Matrix und Element", href: "/faq/matrix-und-element/" },
      {
        label: "Teams wird kostenpflichtig: Was Unternehmen wissen sollten",
        href: "/blog/teams-wird-kostenpflichtig/",
      },
      { label: "Meetling Suite: Videokonferenz und Chat", href: "/loesungen/meetling/" },
    ],
  },
  nextcloud: {
    details: {
      title: "Ihre souveräne Kollaborationsplattform",
      sections: [
        {
          title: "Mehr als Dokumente speichern und teilen",
          text: [
            "Nextcloud ist eine vollständige Suite für sichere Zusammenarbeit. Dateiaustausch mit Kunden, gemeinsames Bearbeiten von Dokumenten und unternehmensweite Kommunikation laufen in einer einzigen Umgebung zusammen, die Sie selbst kontrollieren.",
            "So wird aus einem Datenspeicher eine vollwertige Alternative zu proprietären Collaboration-Suiten: quelloffen, erweiterbar und vollständig in Ihrer Hand.",
          ],
        },
        {
          title: "Mit Add-ons passend für Ihr Unternehmen",
          text: [
            "Zahlreiche Add-ons schneiden Nextcloud auf Ihre Anforderungen zu: Nextcloud Talk für Chat und Videokonferenz, Tasks für das Aufgabenmanagement, Umfragen für schnelle Entscheidungen im Team. Videocalls lassen sich auch über eine Integration von Jitsi Meet planen und durchführen.",
          ],
        },
        {
          title: "Projektmanagement in Nextcloud",
          text: [
            "Projekte managen Sie direkt in der Nextcloud und organisieren Aufgaben in Kanban-Listen, Kalendern und Gantt-Diagrammen.",
          ],
        },
        {
          title: "Anbindung an Ihre Infrastruktur",
          text: [
            "Nextcloud lässt sich über LDAP, OpenID oder SAML in die bestehende Infrastruktur Ihrer Organisation einbinden. Zusätzliche Passwörter sind nicht erforderlich.",
          ],
        },
      ],
    },
    questions: [
      {
        q: "Was ist Nextcloud?",
        a: "Nextcloud ist eine Open-Source-Plattform für Zusammenarbeit: Dateien speichern und teilen, Dokumente gemeinsam bearbeiten, chatten, Videocalls führen und Aufgaben planen. Sie läuft im eigenen Rechenzentrum oder in der eigenen Cloud.",
      },
      {
        q: "Ist Nextcloud eine Alternative zu OneDrive und Google Drive?",
        a: "Ja. Nextcloud dient wie Google Drive und OneDrive als zentraler Dokumentenspeicher. Der Unterschied: Sie bestimmen den Betriebsort und behalten die volle Kontrolle über Ihre Daten, ohne US-Hyperscaler.",
      },
      {
        q: "Kann man in Nextcloud gemeinsam an Dokumenten arbeiten?",
        a: "Ja, mit Nextcloud Office. Mehrere Personen schreiben zusammen an einem Dokument, ohne es herunterzuladen oder per E-Mail zu verschicken.",
      },
      {
        q: "Lässt sich Nextcloud mit Single Sign-on nutzen?",
        a: "Ja. Nextcloud unterstützt LDAP, OpenID und SAML. Zusammen mit Keycloak melden sich Ihre Mitarbeitenden mit einem Konto an allen Anwendungen an.",
      },
      {
        q: "Was übernimmt H2 invent bei Nextcloud?",
        a: "Wir beraten Sie zur passenden Zusammenstellung, richten Nextcloud ein, binden sie an Ihre Benutzerverwaltung an und begleiten den laufenden Betrieb.",
      },
    ],
    related: [
      { label: "Keycloak: Single Sign-on für Nextcloud", href: "/loesungen/keycloak/" },
      { label: "Element Messenger: verschlüsselter Chat", href: "/loesungen/element-messenger/" },
      { label: "Mobiles und modernes Arbeiten", href: "/blog/mobiles-arbeiten/" },
    ],
  },
  keycloak: {
    details: {
      title: "Keycloak: der Grundpfeiler für digitale Souveränität",
      sections: [
        {
          title: "Eine vertrauenswürdige Basis für Identitäten",
          text: [
            "Wer sichere Kommunikation ernst meint, braucht eine vertrauenswürdige Basis für Identitäten und Zugriffe, ohne Abhängigkeit von proprietären Cloud-Diensten. Keycloak ist die führende Open-Source-Lösung für Identity- und Access-Management (IAM) auf Basis von OpenID Connect und SAML.",
            "Seit 2014 wird Keycloak kontinuierlich weiterentwickelt und von Red Hat begleitet. Heute ist es ein etablierter Standard: erprobt, stabil und von der Community getragen.",
          ],
        },
        {
          title: "Identity Provider für alle Anwendungen",
          text: [
            "Als zentraler Identity Provider verwaltet Keycloak sämtliche Benutzeridentitäten und Zugriffsrechte an einem Ort. Single Sign-on, Multi-Faktor-Authentifizierung sowie Rollen- und Rechteverwaltung sind bereits enthalten.",
            "Das bedeutet volle Datenhoheit, volle Kontrolle über den Betriebsort und Unabhängigkeit von Drittanbietern.",
          ],
        },
        {
          title: "Anbindung an die Windows-Domäne",
          text: [
            "Über LDAP und Kerberos binden Sie Keycloak an die bestehende Windows-Domäne an. Ihre Mitarbeitenden nutzen das Konto, das sie schon haben.",
          ],
        },
        {
          title: "Eigene Schritte im Login",
          text: [
            "Keycloak lässt sich erweitern. Soll beim Login oder Logout ein zusätzlicher Schritt laufen, lässt er sich als eigener Authentication Provider umsetzen.",
          ],
        },
      ],
    },
    questions: [
      {
        q: "Was ist Keycloak?",
        a: "Keycloak ist eine Open-Source-Lösung für Identity- und Access-Management. Sie verwaltet Benutzer, Rollen und Rechte zentral und stellt Anwendungen eine gemeinsame Anmeldung über OpenID Connect und SAML bereit.",
      },
      {
        q: "Was bringt Single Sign-on mit Keycloak?",
        a: "Ihre Mitarbeitenden melden sich einmal an und nutzen alle angebundenen Web- und SaaS-Anwendungen. Zugänge vergeben und sperren Sie an einer Stelle statt in jedem System einzeln.",
      },
      {
        q: "Welche Anwendungen lassen sich an Keycloak anbinden?",
        a: "Die meisten modernen Anwendungen, die OpenID Connect oder SAML unterstützen, zum Beispiel Meetling, Nextcloud und Element.",
      },
      {
        q: "Kann Keycloak On-Premise betrieben werden?",
        a: "Ja. Keycloak läuft in der Cloud oder On-Premise in Ihrem Rechenzentrum. Sie entscheiden über den Betriebsort und behalten die Kontrolle über alle Anmeldedaten.",
      },
      {
        q: "Funktioniert Keycloak mit Active Directory und LDAP?",
        a: "Ja. Keycloak bindet bestehende Verzeichnisse über LDAP und Kerberos an, auch eine vorhandene Windows-Domäne.",
      },
    ],
    related: [
      { label: "Migrate FOS-User to Keycloak SSO", href: "/blog/migrate-fos-user-to-keycloak-sso/" },
      { label: "Nextcloud: Zusammenarbeit mit Single Sign-on", href: "/loesungen/nextcloud/" },
      { label: "Hardened Kubernetes: die Plattform darunter", href: "/loesungen/hardened-kubernetes/" },
    ],
  },
  "hardened-kubernetes": {
    details: {
      title: "Kubernetes, das höchsten Sicherheitsstandards genügt",
      sections: [
        {
          title: "Wenn Standard-Kubernetes nicht ausreicht",
          text: [
            "Für Behörden, kritische Infrastrukturen (KRITIS) und Unternehmen mit besonderem Schutzbedarf reicht Standard-Kubernetes nicht aus. Wir bauen auf RKE2 auf, einer CIS-gehärteten Kubernetes-Distribution für sicherheitskritische Umgebungen.",
            "Die Plattform ist vollständig airgapped betreibbar und benötigt keine Verbindung zum öffentlichen Internet.",
          ],
        },
        {
          title: "BSI-Grundschutz als Policy-as-Code",
          text: [
            "Kyverno setzt als Policy-Engine Sicherheitsrichtlinien nach BSI-Grundschutz automatisiert durch und validiert sie kontinuierlich. Die Regeln sind also nicht nur dokumentiert, sondern wirken bei jeder Änderung.",
          ],
        },
        {
          title: "Automatisierung mit eigenem Operator",
          text: [
            "Unser Kubernetes-Operator übernimmt Lifecycle-Management, Updates und Härtungsmaßnahmen, versioniert und ohne manuelle Eingriffe.",
          ],
        },
        {
          title: "Sichere Software-Lieferkette",
          text: [
            "Signierte Container-Images, private Registries und eine lückenlose SBOM-Erfassung schützen vor kompromittierten Komponenten.",
          ],
        },
        {
          title: "Mandantentrennung und Verschlüsselung",
          text: [
            "Multi-Tenancy mit konsequenter Namespace- und Netzwerk-Isolation trennt parallele Workloads. Daten werden at-rest und in-transit verschlüsselt, Secrets zentral verwaltet.",
          ],
        },
        {
          title: "Nachvollziehbar für jedes Audit",
          text: [
            "Logging, Policy-Verstöße und Compliance-Status sind jederzeit nachvollziehbar und lassen sich exportieren.",
          ],
        },
      ],
    },
    questions: [
      {
        q: "Was ist Hardened Kubernetes?",
        a: "Ein Kubernetes, dessen Konfiguration gezielt abgesichert ist. Unsere Plattform nutzt RKE2, eine Distribution nach CIS-Benchmark, und setzt mit Kyverno zusätzlich Richtlinien nach BSI-Grundschutz durch.",
      },
      {
        q: "Was bedeutet airgapped bei Kubernetes?",
        a: "Der Cluster läuft vollständig ohne Internetanbindung, auch in physisch getrennten Netzen. Images und Updates kommen aus einer privaten Registry in Ihrer Umgebung.",
      },
      {
        q: "Für wen eignet sich ein gehärtetes Kubernetes?",
        a: "Für Behörden, Betreiber kritischer Infrastrukturen und Unternehmen mit besonderem Schutzbedarf, die containerisierte Dienste nachweisbar sicher betreiben müssen.",
      },
      {
        q: "Läuft die Plattform On-Premise oder in der Cloud?",
        a: "Beides ist möglich: vollständig On-Premise in Ihrem eigenen Rechenzentrum oder als VS-konforme SaaS-Cloud.",
      },
      {
        q: "Wie unterstützt die Plattform Audits nach BSI-Grundschutz?",
        a: "Richtlinien liegen als Code vor und werden laufend geprüft. Verstöße, Logs und Compliance-Status lassen sich exportieren und als Nachweis verwenden.",
      },
    ],
    related: [
      { label: "Meetling Suite: läuft auf Hardened Kubernetes", href: "/loesungen/meetling/" },
      { label: "Unsere Technologien", href: "/ueber-uns/technologien/" },
      { label: "Deploy a private Git repository with Ansible AWX", href: "/blog/privat-git-repo-and-ansible-awx/" },
    ],
  },
};
