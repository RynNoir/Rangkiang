# Knowledge sources (input for ingestion)

One Markdown file per source: a front-matter block (`key: <JSON value>` per line) followed by the text.
Journal texts carry page markers: `[[page: N]]` = the journal's printed page, `[[pdf_page: N]]` = PDF page
(used when the PDF page count does not match the journal's page range, so no page number is guessed).

## Rules
- Full text is stored only for sources whose licence allows it (Creative Commons, public domain). Keep `license`, `url`, `authors` with every chunk so answers can attribute them (CC BY / BY-SA require attribution; BY-SA derivatives stay BY-SA; BY-NC forbids commercial use).
- Every source starts as `verification_status: "unverified"`. Only a real cultural validator may change it (PRD 15).
- Never invent page numbers. Web pages have no page; use `null`.
- Look-alike Cyrillic letters (spam artefacts) were normalised to Latin in the Wikipedia texts.

## Catalogue (accessed 2026-12-19)
| File | Topic | Licence | Text |
|---|---|---|---|
| `wikipedia-id-makan-bajamba.md` | Makan Bajamba | CC BY-SA 4.0 | yes |
| `wikipedia-id-pasambahan.md` | Pasambahan | CC BY-SA 4.0 | yes |
| `wikipedia-id-tari-pasambahan.md` | Tari Pasambahan | CC BY-SA 4.0 | yes |
| `wikipedia-id-adat-minangkabau.md` | Adat | CC BY-SA 4.0 | yes |
| `wikipedia-id-tradisi-lisan-minangkabau.md` | Tradisi lisan | CC BY-SA 4.0 | yes |
| `wikipedia-id-budaya-minangkabau.md` | Budaya Minangkabau | CC BY-SA 4.0 | yes |
| `wikipedia-id-baralek.md` | Baralek (pesta adat) | CC BY-SA 4.0 | yes |
| `socius-2026-tradisi-lisan-minangkabau.md` | Pepatah-petitih: aturan adat, nilai, fungsi sosial | CC BY-SA | yes |
| `jpipsi-2022-enkulturasi-petatah-petitih.md` | Petatah-petitih & pendidikan karakter | CC BY-NC 4.0 | yes |
| `ethno-2021-pergeseran-nilai-makan-bajamba.md` | Makan Bajamba (Agam) | CC BY-SA | yes |
| `dimensi-2025-fotografi-makan-bajamba.md` | Makan Bajamba (representasi visual) | CC BY 4.0 | yes |
| `naskah-sambah-kato-manunggu.md` | Naskah pasambahan (Amai Bapak / Nan Pangka) | Team-provided, origin not recorded | yes |
| `naskah-baiyo-sambah-katurun.md` | Naskah pasambahan baiyo | Team-provided, origin not recorded | yes |
| `naskah-sambah-kato-katurun.md` | Naskah pasambahan (Sialek / Nan Pangka) | Team-provided, origin not recorded | yes |
| `hakimy-2004-pegangan-penghulu-alua-pasambahan.md` | Alua Pasambahan, pidato adat | Public domain per Wikimedia Commons | no (scanned, needs OCR) |

## Known caveats
- Wikipedia "Makan bajamba" claims the tradition dates from the 7th century; academic sources do not confirm this. Treat as unverified.
- Makan Bajamba Nagari Jawi-Jawi was reported as a 2021 national Intangible Cultural Heritage (WBTb) in news and journal articles; the official Kemendikbud entry was not retrieved, so it is not stored as a source.
- `jpipsi` is NC-licensed: fine for a non-commercial hackathon demo, drop it if the product becomes commercial.

- The three `naskah-*` scripts were supplied by the team as PDFs (2026-12-19). Record the author/narasumber and their consent
  before the repository is made public, and have a validator review them before any expression is marked verified.

## Not imported (no licence statement found in the PDF)
Komunikan (Tazkia) 347, JIGE 4904, Psikosospen 3742, Jurnal Puitika (Unand) 866, Al-Munir (UIN IB) 494, Wisdom (UGM) 17240.
Check each journal's licence page before adding them.
