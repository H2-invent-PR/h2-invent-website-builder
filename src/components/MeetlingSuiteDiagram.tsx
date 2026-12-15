/**
 * Zeichnung: wie die Anwendungen der Meetling Suite zusammenarbeiten. Reines SVG ohne Skript,
 * Farben nur über Tokens. Auf schmalen Bildschirmen horizontal scrollbar, Textfassung steht darunter.
 */

type BoxProps = {
  x: number;
  y: number;
  w: number;
  h?: number;
  title: string;
  sub?: string;
  accent?: boolean;
  dashed?: boolean;
  tag?: string;
};

function Box({ x, y, w, h = 96, title, sub, accent, dashed, tag }: BoxProps) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        fill="var(--paper)"
        stroke={accent ? "var(--ink)" : "var(--rule-2)"}
        strokeWidth={accent ? 2 : 1.5}
        strokeDasharray={dashed ? "6 5" : undefined}
      />
      {accent && <rect x={x} y={y} width={44} height={4} fill="var(--signal)" />}
      <text
        x={x + 16}
        y={sub ? y + h / 2 - 4 : y + h / 2 + 6}
        className="font-display"
        fontSize={17}
        fontWeight={700}
        fill="var(--ink)"
      >
        {title}
      </text>
      {sub && (
        <text x={x + 16} y={y + h / 2 + 18} fontSize={13.5} fill="var(--ink-2)">
          {sub}
        </text>
      )}
      {tag && (
        <text x={x + w - 12} y={y + 22} fontSize={11.5} textAnchor="end" fill="var(--signal)" fontWeight={600}>
          {tag}
        </text>
      )}
    </g>
  );
}

function Label({
  x,
  y,
  children,
  anchor = "start",
}: {
  x: number;
  y: number;
  children: string;
  anchor?: "start" | "middle" | "end";
}) {
  return (
    <text x={x} y={y} fontSize={12.5} fill="var(--ink-2)" textAnchor={anchor}>
      {children}
    </text>
  );
}

const line = { stroke: "var(--ink-2)", strokeWidth: 1.5, fill: "none" } as const;
const media = { stroke: "var(--signal)", strokeWidth: 1.75, fill: "none", strokeDasharray: "5 4" } as const;

export function MeetlingSuiteDiagram() {
  return (
    <figure className="rv mt-12">
      <div className="overflow-x-auto border border-rule bg-tint p-4 sm:p-8">
        <svg
          viewBox="0 0 1200 790"
          role="img"
          aria-labelledby="suite-title suite-desc"
          className="block h-auto w-full min-w-[880px]"
        >
          <title id="suite-title">So arbeiten die Anwendungen der Meetling Suite zusammen</title>
          <desc id="suite-desc">
            Nutzerinnen und Nutzer greifen per Browser oder App auf Meetling Admin, Meetling Chat, Meetling Data Share
            und die optionale E-Mail zu, per Telefon auf Meetling Phone. Meetling Admin fordert Konferenzen beim
            Meetling Provisioner an, der die Medienserver bereitstellt. Über die optionale Meetling Telefoneinwahl sind
            Telefonteilnehmende eingebunden, die optionale Meetling Transkription liefert Mitschriften an Meetling
            Admin. Alles läuft auf Hardened Kubernetes in einer hochsicheren deutschen Cloud, On-Premise oder in der H2
            invent Cloud, auch air-gapped.
          </desc>
          <defs>
            <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M0,0 L10,5 L0,10 z" fill="var(--ink-2)" />
            </marker>
            <marker id="arr-s" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M0,0 L10,5 L0,10 z" fill="var(--signal)" />
            </marker>
            <marker
              id="arr-s-start"
              viewBox="0 0 10 10"
              refX="1"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto"
            >
              <path d="M10,0 L0,5 L10,10 z" fill="var(--signal)" />
            </marker>
          </defs>

          {/* Zugänge */}
          <Box x={40} y={20} w={840} h={64} title="Browser und App" sub="ohne Installation, auch Outlook-Plugin" />
          <Box x={900} y={20} w={260} h={64} title="Telefon" sub="Festnetz, Mobilfunk, Telefonanlage" />

          {/* Anwendungen */}
          <rect x={40} y={128} width={1120} height={150} fill="none" stroke="var(--ink)" strokeWidth={1} />
          <text x={56} y={150} fontSize={12} fontWeight={700} letterSpacing={1.2} fill="var(--ink)">
            MEETLING SUITE · ANWENDUNGEN
          </text>
          <Box x={60} y={166} w={230} title="Meetling Admin" sub="basiert auf Jitsi Admin" accent />
          <Box x={330} y={166} w={170} title="Meetling Chat" sub="verschlüsselter Chat" />
          <Box x={520} y={166} w={160} title="Data Share" sub="Dateien teilen" />
          <Box x={720} y={166} w={160} title="E-Mail" sub="sicher, eigene Server" dashed tag="OPTIONAL" />
          <Box x={920} y={166} w={220} title="Meetling Phone" sub="Telefonanlage" />

          {/* Medien und Dienste */}
          <Box x={60} y={330} w={210} title="Meetling Provisioner" sub="je Konferenz" />
          <rect x={312} y={318} width={288} height={96} fill="var(--paper)" stroke="var(--rule-2)" strokeWidth={1.5} />
          <rect x={306} y={324} width={288} height={96} fill="var(--paper)" stroke="var(--rule-2)" strokeWidth={1.5} />
          <Box x={300} y={330} w={288} title="Medienserver" sub="Audio und Video der Konferenzen" />
          <Box x={640} y={330} w={240} title="Meetling Transkription" sub="Mitschriften" dashed tag="OPTIONAL" />
          <Box
            x={898}
            y={330}
            w={252}
            title="Meetling Telefoneinwahl"
            sub="Telefon in die Konferenz"
            dashed
            tag="OPTIONAL"
          />

          {/* Verbindungen */}
          <path d="M175 84 V162" {...line} markerEnd="url(#arr)" />
          <Label x={183} y={118}>
            planen, beitreten
          </Label>
          <path d="M415 84 V162" {...line} markerEnd="url(#arr)" />
          <path d="M600 84 V162" {...line} markerEnd="url(#arr)" />
          <path d="M800 84 V162" {...line} markerEnd="url(#arr)" />
          <path d="M1030 84 V162" {...line} markerEnd="url(#arr)" />
          <Label x={1038} y={118}>
            Telefonnetz
          </Label>

          <path d="M310 88 V326" {...media} markerStart="url(#arr-s-start)" markerEnd="url(#arr-s)" />
          <text x={318} y={112} fontSize={12.5} fill="var(--signal)" fontWeight={600}>
            Audio, Video
          </text>

          <path d="M120 262 V326" {...line} markerEnd="url(#arr)" />
          <Label x={112} y={300} anchor="end">
            anfordern
          </Label>
          <path d="M270 378 H296" {...line} markerEnd="url(#arr)" />
          <Label x={140} y={448}>
            stellt bereit
          </Label>
          <path d="M588 378 H636" {...media} markerEnd="url(#arr-s)" />
          <path d="M760 330 V306 H240 V266" {...line} markerEnd="url(#arr)" />
          <Label x={680} y={300}>
            Mitschrift
          </Label>
          <path d="M1030 262 V326" {...line} markerStart="url(#arr)" markerEnd="url(#arr)" />
          <Label x={1038} y={300}>
            SIP
          </Label>
          <path d="M500 426 V456 H1030 V430" {...media} markerStart="url(#arr-s-start)" markerEnd="url(#arr-s)" />
          <text x={765} y={450} fontSize={12.5} fill="var(--signal)" fontWeight={600} textAnchor="middle">
            Audio der Telefonteilnehmenden
          </text>

          {/* Anmeldung */}
          <rect x={40} y={488} width={1120} height={44} fill="var(--paper)" stroke="var(--rule-2)" strokeWidth={1.5} />
          <text x={600} y={516} fontSize={14} textAnchor="middle" fill="var(--ink)">
            <tspan fontWeight={700}>Keycloak</tspan> · eine Anmeldung für alle Anwendungen (SSO)
          </text>

          {/* Plattform */}
          <rect x={40} y={552} width={1120} height={70} fill="var(--ink)" />
          <rect x={40} y={552} width={56} height={4} fill="var(--signal)" />
          <text
            x={600}
            y={584}
            className="font-display"
            fontSize={20}
            fontWeight={700}
            textAnchor="middle"
            fill="var(--paper)"
          >
            Hardened Kubernetes
          </text>
          <text x={600} y={606} fontSize={13.5} textAnchor="middle" fill="var(--ink-3)">
            cloud-nativ betrieben, gehärtet nach Empfehlungen des BSI
          </text>
          <path d="M226 622 V650 M600 622 V650 M974 622 V650" {...line} />
          <Box x={40} y={650} w={372} h={64} title="Hochsichere deutsche Cloud" />
          <Box x={414} y={650} w={372} h={64} title="On-Premise" />
          <Box x={788} y={650} w={372} h={64} title="H2 invent Cloud" />
          <text x={600} y={756} fontSize={14} textAnchor="middle" fill="var(--ink-2)">
            Auf Wunsch{" "}
            <tspan fontWeight={700} fill="var(--ink)">
              air-gapped
            </tspan>
            : Betrieb ganz ohne Verbindung ins Internet
          </text>
        </svg>
      </div>
      <figcaption className="mt-3 text-sm text-ink-2">
        Schwarze Pfeile: Steuerung und Daten. Rote gestrichelte Linien: Audio und Video. Auf kleinen Bildschirmen
        seitlich scrollen.
      </figcaption>
    </figure>
  );
}
