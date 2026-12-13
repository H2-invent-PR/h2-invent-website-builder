---
title: CSP-Header für mehr Sicherheit auf Webseiten
description: "Wie eine Content-Security-Policy verhindert, dass Ihre Website unbemerkt Daten an Dritte schickt, und wie Sie die Richtlinie ohne Risiko einführen."
date: 2026-12-10
tags: [sicherheit, webentwicklung, nginx]
category: Sicherheit
image: ./header.jpg
imageAlt: Serverschränke mit Netzwerkkabeln im Rechenzentrum
author: H2 invent Team
related: [tutorials/keycloak-sso, blog/meetling-1-5]
---

## Warum ein CSP-Header?

Viele Content-Management-Systeme laden über Themes und Plugins Skripte, Schriften oder Zählpixel von fremden Servern. Der Betreiber merkt davon oft nichts. Eine [Content-Security-Policy](https://developer.mozilla.org/de/docs/Web/HTTP/CSP) legt fest, aus welchen Quellen der Browser überhaupt etwas laden darf.

## So ist der Header aufgebaut

Der Header besteht aus Direktiven. Jede gilt für eine Art von Ressource:

```text
Content-Security-Policy: default-src 'self';
  img-src 'self' data:;
  script-src 'self';
  frame-ancestors 'none';
```

| Direktive | Wirkung |
| --- | --- |
| `default-src` | Gilt für alles, was nicht eigens geregelt ist. |
| `script-src` | Erlaubte Quellen für JavaScript, ohne `unsafe-inline`. |
| `frame-ancestors` | Verhindert, dass fremde Seiten Ihre Seite einbetten. |

## Ohne Risiko testen

1. Die Policy zuerst als `Content-Security-Policy-Report-Only` ausliefern.
2. Die Meldungen in der Browser-Konsole prüfen und die Policy anpassen.
3. Erst dann scharf schalten.

> Tipp: Für Meetling und unsere gehosteten Dienste setzen wir die Header am Ingress, damit jede Anwendung dieselbe Policy bekommt.

## Beispiel für nginx

```nginx
add_header Content-Security-Policy "default-src 'self'; frame-ancestors 'none'" always;
```
