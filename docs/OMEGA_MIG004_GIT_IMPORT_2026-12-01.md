# MIG-004 — import lokalnych obiektów Git (2026-12-01)

Base `f7209e2bcc541a659d8029756782258609bafac4`. Niezależny zakres MIG-004, bez zmiany wymogu pełnej kopii MIG-003. Wyłącznie main, brak uruchomienia płatnej infrastruktury i publikacji prywatnych plików.

## Implementacja
- `scripts/omega_import.py`: wspólny wewnętrzny silnik odtwarzania z walidowanego manifestu i czytnika części. Dotychczasowy publiczny kontrakt `restore(directory, trusted_manifest_sha256, output)` zachowany.
- `scripts/omega_git_import.py`: lokalne obiekty Git, jawny 40-znakowy SHA commita i grupa `archive/chunks/<group>`. Wymagany SHA-256 manifestu; każde źródło jest zwykłym blobem 100644, rozmiar i Git SHA-1 sprawdzane przed przyjęciem, SHA-256 części i całości przez wspólny silnik. Brak podążania za symlinkami zapisanymi w drzewie; brak symbolicznych refów. Zmiany worktree/HEAD nie wpływają na wynik.
- Limit 64 MiB/fragment, 4096 części, 1 GiB domyślnie na archiwum, jawny limit do 20 GiB; brak dodatkowej kopii wszystkich części na dysku. Wspólna kontrola ZIP, publikacja bez nadpisania, sprzątanie pliku tymczasowego. Zaufany lokalny checkout i katalog docelowy są założeniami; nie jest to izolacja złośliwego procesu o tych samych uprawnieniach.
- Git uruchamiany bez shell, z limitem 15 s na subprocess, wyłączonymi protokołami, lazy-fetch i replace-objects. Nie klonuje, nie wykonuje fetch/push i nie wykonuje zawartości archiwum. Użytkownik odpowiada za wolne miejsce i lokalną ścieżkę poza publicznym repo.
- Root package.json rejestruje `omega:restore-git` oraz `test:omega-git`.

## Użycie
`python3 -m scripts.omega_git_import REPO COMMIT GROUP MANIFEST_SHA256 OUTPUT [--max-bytes N]`

Argumenty: ścieżka zaufanego lokalnego repozytorium z kompletnymi obiektami, pełny SHA commita, nazwa grupy z manifestem omega-chunks-v1, niezależnie zaufany SHA-256 bajtów manifestu, nieistniejąca ścieżka wyjściowa. Każda część musi zawierać w manifestie `git_sha`. Nie udostępniać prywatnych danych w publicznym Git. Brak archiwum lub niezgodność oznacza błąd, nie automatyczną rekonstrukcję zastępczą.

## Weryfikacja NATIVE
CPython 3.13.5, Git 2.47.3, Linux. Izolowana kopia dokładnego produkcyjnego importera i nowych modułów, rzeczywiste lokalne repozytoria Git (main), rzeczywiste ZIP i system plików; z security_scan.py użyto niezmienionej produkcyjnej funkcji read_regular oraz importów os/stat. Nie pełny checkout ani pełna regresja repo.
- RED: `python -m unittest discover -s tests -p test_omega_git_import.py -v` — brak modułu, exit 1.
- GREEN: to samo polecenie — 9/9 PASS, exit 0.
- Regresja: `python -m unittest discover -s tests -v` w izolowanym zestawie zawierającym dokładny poprzedni test_omega_archive_hardening.py — 18/18 PASS, zero failure/skip, exit 0 (0.285 s).
- Rzeczywisty subprocess CLI: poprawny JSON raportu, archiwum 133 B zgodne bajtowo i SHA-256; exit 0. `python -m py_compile scripts/omega_import.py scripts/omega_git_import.py tests/test_omega_git_import.py` — exit 0.
- Testy GIT-01..09: przypięty commit mimo zmiany HEAD/worktree, kotwica i ref symboliczny, niezgodny Git SHA, brak części, symlink w drzewie, budżet i niebezpieczna grupa, wspólny ZIP gate, regresja local restore, niezgodny SHA-256 części i całości.
- Log SHA-256: RED 69635feef1cd07d67852f611e095ccdf23d57da3bf3d7af39a7cc83d2fae43c3; GREEN a4bbb548cbd28ce268a94733cd7589e933913b66f954ac9dc8122a65c68e57c8; regresja f6ec6b0287256a96a70e7d1353aa0c2ccf10efb54e6fefe58790b843a38e2aed; CLI 49e58a6fb4465772f71bfbfdf77fc61f26ce140315b44e149e3c6237e9d13962.
- Git blob: omega_import ac69e84d6f88e2d77c41eeeb78adc6e1bd0e7654; omega_git_import 5fcbaa4edaf88921afe1520c3291bb8cbb56837b; nowe testy 62a9a45c787efd50e8d87af58713d260b5401e58; wcześniejsze testy f9aeea16cb24cfb174586a14af13c81bef7146ce.

## Dane rzeczywiste — odrębny dowód
Dwa istniejące prywatne strumienie v6 odczytano z przypiętego drzewa przez autoryzowany konektor GitHub jako base64. Sprawdzono rzeczywiste zdekodowane bajty, rozmiary, zgodność Git SHA zwróconego przez API z manifestem i SHA-256 każdego fragmentu oraz sumy kompletnego strumienia. Łącznie 15 części i 8 985 424 B, oba końcowe SHA-256 zgodne. Algorytm SHA-256 uruchomiony strumieniowo w V8, przed użyciem zaliczone trzy znane wektory: pusty ciąg, abc, milion znaków a. Prywatne identyfikatory źródłowe i zawartość niepublikowane w tym repozytorium. To dowód odczytu i integralności strumieni, nie dowód odtworzenia ich na urządzeniu przez nowy CLI, uruchomienia modelu lub całej migracji v1–v6.

MIG-004 PARTIAL, MIG-003 PARTIAL, GATE-09 OPEN. Nie uruchomiono pełnej aplikacji ani inferencji. Materiałów niedostępnych z Biblioteki nie zastąpiono fixture ani danymi z innej wersji.
