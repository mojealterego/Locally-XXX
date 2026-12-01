# MIG-004 — walidacja archiwów (2026-12-01)

## Zakres
Base commit: a3968000ce309cc42e5a6256ef18d97cd3864ac5. Poprawka niezależna od brakujących zasobów MIG-003; nie uchyla wymogu pełnej kopii 1112/1112. Bez zmian polityk bezpieczeństwa, licencji, kosztów i gałęzi.

## Implementacja
- ZIP: walidacja hierarchii plik/katalog niezależna od kolejności wpisów; zakaz aliasów NFC/casefold, powtórzeń, nazw urządzeń Windows, segmentów .git, końcowych kropek/spacji i niezgodności typu wpisu; limity głębokości, długości i liczby węzłów.
- Strumieniowy odczyt każdego wpisu (także katalogu), kontrola rozmiaru, istniejące limity ekspansji, CRC przez bibliotekę zipfile.
- Manifest JSON: odrzucanie powtórzonych kluczy, root innego typu niż obiekt oraz stałych i liczb zmiennoprzecinkowych. Manifest pozostaje formatem opartym na liczbach całkowitych; nie akceptuje dodatkowych pól z float. Zachowana kontrola SHA-256 manifestu, części i wyniku oraz publikacja bez nadpisywania.
- Bez ekstrakcji ZIP i wykonywania kodu; nie jest to dowód bezpieczeństwa zawartości ani zgoda na publikację.

## Dowody
NATIVE; CPython 3.13.5, Linux, izolowany katalog roboczy. Oryginalny importer zgodny z Git blob f0782d005f508efcdce9236d96fbbeb9df903010. Nowy importer b043a825bc0ecc3f60b5ac83c3f07b9c1f852385; testy f9aeea16cb24cfb174586a14af13c81bef7146ce. Z security_scan.py (repo blob c68b4769fecdf810e8e46ca2182f163c9258ddad) użyto niezmienionej rzeczywistej funkcji read_regular oraz importów os/stat w izolowanej kopii, nie całego modułu. Sześć istniejących metod MIG z tests/test_omega_three.py wraz z fixture uruchomiono w wyodrębnionej klasie, nie cały pakiet SEC/GGUF.

| Dowód | Wynik |
|---|---|
| RED: python -m unittest discover -s tests -p test_omega_archive_hardening.py -v | 9 metod, 16 niezaliczonych przypadków/subtestów, 1 błąd; exit 1 |
| GREEN: to samo polecenie | 9/9 metod PASS; exit 0 |
| NATIVE: python -m unittest discover -s tests -v (izolowany zestaw) | 15/15 PASS; exit 0 |
| python -m py_compile scripts/omega_import.py tests/test_omega_archive_hardening.py | exit 0 |
| check_zip: OMEGA_X_Locally_Uncensored_Android_Source_v0.1.zip | 5893 wpisy PASS |
| check_zip: locally-uncensored-master.zip | 6279 wpisów PASS |

Logi SHA-256:
- RED 877d9703319407efbca0925ecb58adbcb46b05e2534a412589d625af888a12d1
- GREEN 027b4c47de56c07d2e19321f54beb2d22f901043cfa40dd9c29b654c35bab28f
- Regresja 4f59fe2e2c0d196c55d85d6b4d4fcdd9d0db9de879d71f4a5952ea4d2031cb9f

Test IDs MIG004-01..09: kolizja hierarchii (obie kolejności), aliasy Unicode/casefold, nieprzenośne nazwy, typ wpisu, duplikaty kluczy, niepoprawny root/NaN, poprawne odtworzenie i brak nadpisania, uszkodzenie części i kotwicy, brak publikacji i sprzątanie przy kolizji. Istniejące regresje: restore, wrong_anchor, bad_part, traversal, no_overwrite, symlink. Fixtures generowane deterministycznie; brak RNG. ZIP-y użytkownika sprawdzono lokalnie bez publikacji danych. Nie przeprowadzono pełnego checkoutu, pełnej regresji repo ani importu wszystkich OMEGA-X v1–v6. MIG-004 pozostaje PARTIAL; niezależna poprawka nie oznacza zamknięcia MIG-003.
