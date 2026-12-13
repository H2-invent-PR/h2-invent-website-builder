import next from "eslint-config-next";

const config = [
  ...next,
  { ignores: ["out/**", ".next/**", ".content/**", "public/**", "coverage/**", "src/generated/**", "next-env.d.ts"] },
  {
    rules: {
      // Farben nur aus src/design/tokens.css: keine Hex-Werte in Komponenten.
      "no-restricted-syntax": [
        "error",
        {
          selector: "Literal[value=/#[0-9a-fA-F]{6}\\b/]",
          message: "Feste Farbwerte nur in src/design/tokens.css. Bitte Token-Klasse oder var(--…) nutzen.",
        },
      ],
    },
  },
];

export default config;
