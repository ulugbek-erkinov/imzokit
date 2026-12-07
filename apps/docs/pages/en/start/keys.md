---
title: "API-KEY, VPN key and SiteID"
description: "The three keys in E-IMZO: API-KEY (browser → E-IMZO), VPN key (e-imzo-server → vpn.e-imzo.uz) and SiteID (mobile ID-card flow). When you need each one."
---
These are three different things, and none of them is the user's signing key.

| | API-KEY | VPN key | SiteID |
| --- | --- | --- | --- |
| What | A string bound to your domain | A `*.key` file and password, with a truststore | A short id of your information system |
| Why | Lets pages on that domain call the local E-IMZO | Lets e-imzo-server reach `vpn.e-imzo.uz` for certificate status and timestamps | Tells the E-IMZO ID-CARD service which UPLOAD URL gets the PKCS#7 |
| Where | Browser → E-IMZO | e-imzo-server → VPN | Mobile flow only |
| In ImzoKit | `connectDesktop({ apiKeys })`, sent only to E-IMZO older than v6 | `config.properties` | `mobile.siteId` |

The API-KEY and VPN key are issued by the Scientific Information Center of New Technologies. E-IMZO v6 loads the API-KEY for the page's domain by itself. ImzoKit ships the public test keys for `localhost` and `127.0.0.1`. On test domains, turn on Developer Mode in the E-IMZO tray menu.

## The key object (`KeyRef`)

`useKeys()`, `store.refreshKeys()` and `<imzo-login>` give each key as one flat object. The field names match `Person` on the backend, so `tin` means the same thing in the browser and on the server.

| Field | Example | Notes |
| --- | --- | --- |
| `id` | `"pfx:7700001"` | Stable; use it as a React `key` or `<option value>` |
| `kind` | `"pfx"` | `pfx`, `ytks`, `idcard`, `baikey`, `ckc`, `uzgrd`, `ftjc` |
| `label` | `"Ivanov Ivan"` | For lists; devices show `"ID-karta"` and so on |
| `name` | `"IVANOV IVAN"` | Owner (CN), equal to `user.name` on the backend |
| `pinfl` | `"30000000000000"` | Personal identification number |
| `tin` | `"400000000"` | The person's TIN |
| `organization`, `organizationTin`, `title` | | On organisation keys |
| `serialNumber`, `validFrom`, `validTo` | | `validTo` is a `Date` |
| `expired` | `false` | Whether the certificate has expired |
| `hardware` | `false` | ID card, token or smart card |
| `locations` | `["C:\\DSKEYS\\DS123.pfx"]` | A file on several disks is listed once, with every location here |

The object is frozen and safe to log: there is nothing secret in it. To keep a selection, store `id` and look the key up again in the list.
