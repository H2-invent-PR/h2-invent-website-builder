---
title: Migrate FOS-User to Keycloak SSO
description: "Schritt für Schritt: So binden Sie eine Symfony-Anwendung mit FOS-User an Keycloak an und melden Nutzer per OpenID Connect mit einem einzigen Konto an."
date: 2024-05-14
tags: [keycloak, symfony, sso]
category: Tutorial
order: 1
author: H2 invent Team
---

## Voraussetzungen

- Ein laufender Keycloak mit eigenem Realm
- Eine Symfony-Anwendung mit FOS-User

## Client in Keycloak anlegen

Legen Sie einen vertraulichen Client an und tragen Sie die Redirect-URL Ihrer Anwendung ein.
