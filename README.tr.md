# repograde

*Türkçe · [English](README.md)*

**Repo'nun ilk izlenimini puanla — bir işveren ya da katkıcı yapmadan önce.**

[![CI](https://github.com/ato113/repograde/actions/workflows/ci.yml/badge.svg)](https://github.com/ato113/repograde/actions/workflows/ci.yml)
[![Node](https://img.shields.io/badge/node-18%2B-339933)](https://nodejs.org)
[![Lisans: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

Biri repo'na on saniyeliğine giriyor. README var mı? Lisans? Testler? Yoksa
commit'lenmiş bir `node_modules` ve unutulmuş bir `.env` mi var? `repograde` bu
ilk izlenimi belirleyen şeyleri kontrol eder, sana bir not ve bir yapılacaklar
listesi verir.

```console
$ npx repograde

my-project
Grade: C  (65/100)

  [+] README         30/30  README.md, 142 lines
  [+] License        15/15  LICENSE present
  [ ] Tests          0/15   no test files found
  [+] CI             15/15  1 workflow(s)
  [+] .gitignore     10/10  present
  [ ] Description    0/5    no description in the project manifest
  [ ] Contributing   0/5    no CONTRIBUTING guide
  [+] Hygiene        5/5    no committed junk or secrets

To improve:
  - Add tests — even a few signal that the code is trustworthy.
  - Add a one-line description to package.json / pyproject.toml.
  - Add CONTRIBUTING.md so people know how to help.
```

## Çalıştırma

Kuruluma gerek yok:

```bash
npx repograde                 # mevcut klasörü puanla
npx repograde path/to/repo    # başka bir repo'yu puanla
```

Ya da kur:

```bash
npm install -g repograde
repograde --help
```

## Neyi puanlar

| Kontrol | Puan | Neyle kazanılır |
|---------|-----:|-----------------|
| README | 30 | Var; başlıklar, bir kod örneği, kurulum/kullanım bölümü ve yeterli detay |
| Lisans | 15 | Bir `LICENSE` / `COPYING` dosyası |
| Testler | 15 | Bir test klasörü ya da `*.test.*` / `*_test.*` dosyaları |
| CI | 15 | Bir GitHub Actions workflow'u (ya da Travis/CircleCI/Azure) |
| .gitignore | 10 | Var |
| Açıklama | 5 | `package.json` ya da `pyproject.toml`'da bir açıklama |
| Katkı | 5 | Bir `CONTRIBUTING` rehberi |
| Hijyen | 5 | Commit'lenmiş `node_modules`, `.env`, anahtar veya `.DS_Store` yok |

Notlar: **A** 90+, **B** 75+, **C** 60+, **D** 40+, altı **F**.

README kontrolü bilerek en ağır — asıl okunan şey o. Kademeli puanlanır, yani
tek satırlık bir README bile biraz puan alır ve neyin notu yükselteceğini
tam görürsün.

## CI'da kullan

`--fail-under`, repograde'i bir eşiğe dönüştürür; repo belirlediğin barajın
altına düşemez:

```yaml
- run: npx repograde --fail-under 75
```

`--json`, kendi araçların için tam dökümü verir:

```bash
npx repograde --json | jq '.checks[] | select(.score < .max)'
```

## Hijyen .gitignore'u dikkate alır

`npm install` çalıştırdığın için çalışma klasöründe duran bir `node_modules`
**işaretlenmez** — repograde `.gitignore`'unu okur ve yalnızca gerçekten
commit'lenecek şeyleri sayar. Gerçek hataları işaretler: ignore edilmemiş bir
`node_modules`, `.env` veya özel anahtar.

## Tasarımdan dürüst

repograde kendi CI'ında kendini puanlar. Bu proje başladığında **F** aldı —
README yok, lisans yok, commit'lenmiş bir `node_modules`. Kontroller sana
uyguladıklarının aynısı; ayrıcalık yok.

## Geliştirme

```bash
npm ci
npm test          # 34 test (vitest)
npm run typecheck
npm run build
```

Kontroller küçük bir `RepoFS` arayüzü üzerinde saf fonksiyonlar, bu yüzden
bellek-içi bir dosya ağacına karşı test edilir — hızlı, birim testler için geçici
klasör yok. CLI testleri uçtan uca gerçek geçici repo'lar kullanır.

## Katkı

Yeni bir kontrol, `RepoFS`'ten bir `Check` sonucuna giden bir fonksiyon;
`src/checks.ts` içindeki listeye eklenir. Her kontrolü bağımsız tut ve esirgediği
puan için net bir tavsiye ver.

Yapay zekâ destekli katkılar sorun değil; yeter ki pull request'te belirt ve
gönderdiğin kodu açıklayabil.

## Lisans

MIT — [LICENSE](LICENSE) dosyasına bak.
