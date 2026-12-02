# Publishing an atlas

Open **Public Atlas** in the signed-in workspace and choose the domain, permanent URL slug and content to share. The selection describes one edition of one domain. A domain with zero selected papers publishes its introduction. Selecting one paper creates a shareable paper edition. Select the relevant directions to publish a topic.

Use **Preview** to inspect the exact visitor-facing projection. Publishing creates the edition at `/explore/<slug>`. Publishing to the same slug replaces its content and increments its version. Another owner cannot claim that slug. An owner can maintain several editions of the same domain. The anonymous atlas index lists active publications.

## Fields and relationships

The public projection includes selected domain and direction names, descriptions, colors, paper bibliographic metadata, external links, dates and verification state. A direction whose parent was omitted appears at the root of the selected hierarchy. Method labels require selection. Indexed paper text, dataset associations, private tags, collections, notes, ideas, owner information, import jobs and audit trails stay in the workspace.

A relationship must be explicitly selected, verified with evidence and connect two selected papers. Visitors see its type, endpoints and verification status. Evidence text, source notes and confidence stay in the workspace. The public paper source link comes from its bibliographic URL or identifier. Owner-entered metadata-source notes stay private.

## Revision and withdrawal

Editing paper metadata in the workspace leaves the current edition at its published version. Preview and publish again to update readers. Editing a published relation withdraws the old edge until its replacement is explicitly published. Deleting a published paper removes the paper and incident edges from every active edition in one database transaction. Deleting a method or direction also clears public references to it.

**Unpublish** deactivates the entire named edition. Its page, API, search and exports immediately become unavailable to new requests. A record in another active edition remains public there. Republishing an inactive slug creates the next version. Visitors who previously saved an export retain their local copy.

## Endpoints

| Method | Route | Operation |
|---|---|---|
| POST | `/api/publish` | Owner-authenticated `preview`, `publish` or `unpublish` |
| GET | `/api/public` | Active publication names and slugs |
| GET | `/api/public/<slug>` | Public snapshot |
| GET | `/api/public/<slug>?q=...` | Search selected paper metadata |
| GET | `/api/public/<slug>?id=...` | One selected paper |
| GET | `/api/public/<slug>?format=ris` | Download public bibliography in JSON, CSV, RIS or BibTeX |

The publish request takes `domainId`, `slug`, `paperIds`, `directionIds`, optional `methodIds`, optional `relationIds` and an optional edition `name`. Omitted selections are empty. All selected records must belong to the signed-in owner and the chosen domain. Unpublish requires the slug.
