// Geschäftsführung für „Über uns“ und JSON-LD (Organization.founder).
// Quellen: Impressum, Beitrag blog/rkw-kompetenzzentrum, Speaker-Übersicht univention-summit.de.
export type Person = {
  name: string;
  role: string;
  text: string;
  link?: { label: string; href: string };
  /** Zertifizierungen genau wie auf der Urkunde. Leer = Zeile erscheint nicht. */
  certifications: string[];
};

export const PEOPLE: Person[] = [
  {
    name: "Andreas Holzmann",
    role: "Mitgründer und Geschäftsführer",
    text: "Gründete H2 invent 2019 mit seinem Bruder Emanuel. Zuvor führte er in einem IT-Beratungsunternehmen Projekte für DAX-Konzerne und internationale Unternehmen durch.",
    link: { label: "Gründen in Lörrach: Beitrag mit dem RKW", href: "/blog/rkw-kompetenzzentrum/" },
    certifications: [],
  },
  {
    name: "Emanuel Holzmann",
    role: "Mitgründer und Geschäftsführer",
    text: "Betreut Kunden im VS-Bereich und unterstützt Unternehmen und Kommunen dabei, ihre IT für die Zukunft aufzustellen: mit sicheren Arbeitsplätzen, geschützten Dokumenten und Gesprächen.",
    link: { label: "Keynote auf dem Univention Summit 2027", href: "/blog/meetling-auf-dem-univention-summit-2027/" },
    certifications: [],
  },
];
