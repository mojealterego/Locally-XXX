# OMEGA-X / Locally-XXX — Roadmapa i rejestr stanu

Data aktualizacji: 2026-11-20. Obowiązuje [VALIDATION_POLICY v3.0](VALIDATION_POLICY.md): niedostępną infrastrukturę zastępujemy deterministycznymi testami symulacyjnymi. Tryby NATIVE, DETERMINISTIC-SIMULATION i HYBRID. SIM-PASS zamyka przebadane kryterium inżynieryjne bez fizycznego powtórzenia; PHYSICAL jest wyłącznie informacją o faktycznym wykonaniu. Zewnętrzny audyt i zewnętrzna certyfikacja nie są wymaganiami odbiorowymi. [Dyrektywa v3.0](AUTONOMOUS_ENGINEERING_DIRECTIVE.md). Zasada: status `POTWIERDZONE` wymaga wskazania konkretnego dowodu, `CZĘŚCIOWE` oznacza brak przynajmniej jednego kryterium odbioru, `BRAK` oznacza brak kodu/dowodu w docelowym repozytorium.

| ID | Obszar | Status | Dowód / warunek domknięcia |
| --- | --- | --- | --- |
| MIG-001 | Punkt odniesienia upstream Locally Uncensored 2.6.7 | POTWIERDZONE | Gitlink do SHA `6d96ab92...`, `.gitmodules`, `scripts/upstream-gate.mjs` |
| MIG-002 | Oryginalne autorstwo i AGPL-3.0-only | POTWIERDZONE | README, źródłowe LICENSE i package.json; zachować oznaczenia |
| MIG-003 | Niezależna pełna kopia 1112 plików upstream | CZĘŚCIOWE — BLOKADA KOLEJNOŚCI | 2026-12-02: 1111/1112 na właściwych ścieżkach Git (0 rozbieżności, 0 nadmiarowych plików); 1112/1112 odzyskiwalnych bezstratnie. Cztery rzeczywiste fragmenty PNG ponownie pobrano i zweryfikowano (Git SHA-1 oryginału i identyczna zawartość upstream). Tryb `restore-recovery` odtwarza lokalne drzewo bez sieci, z niezmienioną ścisłą kontrolą końcową; 25/25 testów NATIVE (9 nowych, 16 regresji) PASS na kontrolowanych danych. Publikacja oryginalnego PNG w docelowym main nadal zablokowana HTTP/2; brak dowodu 1112/1112 w docelowym drzewie. [Dowody](OMEGA_MIG003_OFFLINE_2026-12-02.md). |
| MIG-004 | OMEGA-X v1–v6 / archiwa i modele | IMPLEMENTED / PARTIALLY VERIFIED | Import lokalny i Git z SHA-256, kontrolą ZIP oraz nową bramką strukturalną Safetensors dla deklarowanego typu pliku. ST-01..09 i IMPORT-ST-01..05: 14/14 PASS (rzeczywisty kod, Git i pliki testowe). Wcześniejsza weryfikacja dwóch strumieni v6 (15 części, 8 985 424 B) zachowana; w tej sesji dodatkowo sprawdzono 288 tensorów oryginalnego nagłówka v6. Prywatne wagi nieopublikowane. Pozostałe archiwa, przyjęcie przez rzeczywisty runtime i inferencja otwarte. [Dowody](OMEGA_MIG004_SAFETENSORS_2026-12-01.md). |
| SEC-001 | Bramka niezmienności źródeł | TESTOWANE LOKALNIE | `scripts/upstream-gate.mjs`, `tests/upstream-gate-security.test.mjs` — 15/15 PASS w lokalnym środowisku Node 22.16.0, Git 2.47.3, Linux; pełne testy aplikacji osobno |
| SEC-003 | Niezależna walidacja materializacji źródeł względem przypiętego indeksu | ZAIMPLEMENTOWANE / TESTOWANE LOKALNIE | `scripts/index-trust.mjs`, `scripts/snapshot-integrity.mjs`, `scripts/vendorize.mjs` — 15/15 testów snapshotu i 11/11 importera; wspólna kotwica SHA-256, ścisła kontrola manifestu i trybów, weryfikacja przed publikacją. Pełna rzeczywista materializacja pozostaje otwarta |
| SEC-002 | Skan sekretów, licencji i zależności przed publikacją | IMPLEMENTED PARTIAL | Skan offline + przypięty OSV i 8 nowych testów lockfile. Ścisły JSON, zgodność bezpośrednich zależności/root i dokładnych wersji, kontrola deklarowanego źródła npm. Realne metadane 506 pakietów: brak rozbieżności w sprawdzonym zakresie. Pełny skan, kompletna baza OSV, licencje i weryfikacja bajtów zależności pozostają otwarte. |
| RAG-001 | RAG: XLSX, polskie znaki, limity PDF/DOCX/XLSX | NAKŁADKA ZAIMPLEMENTOWANA / TESTY MODUŁU PASS | `overlays/rag/`: 23 kotwice w czterech źródłach, 23 testy Chromium i 6 nowych TypeScript/Node. Jednoprzebiegowe BM25 exact-token, limity korpusu i wektorów, walidacja indeksów embeddingów, wybór rodziny backendu raz na operację. Pozostaje pełne uruchomienie nakładki w aplikacji, PDF.js/Mammoth i tożsamość modelu/backendu przy zmianie konfiguracji. |
| PL-001 | Morfologia domenowa i dowód relewancji pamięci PL | IMPLEMENTED / PARTIAL VERIFIED | 27 rodzin, wspólna tokenizacja, 9 nowych kotwic, 16 nowych testów + 6 regresji PASS; scorer z przypiętego źródła, fallback store zintegrowany statycznie. Pełna aplikacja i generalizacja językowa otwarte. [Dowody](OMEGA_V4_PL_EVIDENCE.md) |
| RUN-002 | Przygotowanie zweryfikowanego katalogu roboczego bez submodułu | TESTOWANE LOKALNIE | `scripts/staged-runtime.mjs`, 18/18 testów; zakotwiczenie SHA-256 indeksu, jawne odstępstwo tylko dla 2 zasobów dokumentacji. Porównano indeks 1112/1112 z drzewem upstream. Build i rzeczywisty snapshot lokalnie nieuruchomione. |
| RUN-001 | Desktop build Tauri/React/Rust | SIM-PASS (orkiestracja) / PHYSICAL NOT_RUN | Produkcyjny kontroler procesów `scripts/runtime_control.py`: 6/6 testów, SIM-RUN-01..03. Lokalny proces/timeout, symulowany toolchain, bezpieczny restart. Faktyczny build i binarium aplikacji niepotwierdzone. |
| AND-001 | Natywne APK Android / Termux / S24 Ultra | IMPLEMENTED PARTIAL | SIM-AND-03 SIM-PASS; rozszerzenie rzeczywistego MainActivity Tauri 2.10.1 (`overlays/android/`, `runtime:build --native-lifecycle`), 8 testów Python + 8 Kotlin/JVM z modelowanym SDK; prywatny checkpoint, fencing Activity, wykrycie zmiany procesu, ARM64, backup false, przypięty podpis/pakiet. SIM-AND-01/02 pozostają PARTIAL: Rust mobile entrypoint, WebView IPC i odtworzenie sesji/zadań GPU. Fizyczne powtórzenie zaliczonych kontraktów niewymagane. |
| GGUF-001 | Offline inwentaryzacja GGUF i heurystyka RAM | IMPLEMENTED / TESTED (STRUKTURA) | `scripts/gguf-inventory.mjs` (9 testów) i `scripts/gguf_layout.py` (9 testów): kontrola wymiarów, bloków, offsetów, wyrównania, kolizji i granic pliku; nieznane typy odrzucane. Bez rzeczywistych wag ani inferencji. |
| GPU-001 | Lokalna inferencja GGUF / ComfyUI / 8K | SIM-PASS (9-bramkowa macierz: zakres GPU) | SIM-GPU-01/02/03 zaliczone. HYBRID: istniejąca ścieżka managed GPU + nadzór dedykowanego procesu, ograniczony restart wyłącznie na bezpiecznej granicy, kontrola właściciela socketu, stop aktywnego własnego backendu bez działania na obcym procesie, kwarantanna niepewnego POST. 6 kafli / 6 POST po rzeczywistym restarcie testowego backendu. Integracja funkcji z UI pozostaje implementacyjnym wymaganiem aplikacji; rzeczywiste modele i fizyczna telemetria NOT_RUN, niewymagane do powtórzenia zaliczonej symulacji. |
| CI-001 | Bezpłatna walidacja offline | TESTOWANE LOKALNIE (BRAMKI) | 78/78 Node, 149/149 Python, 23/23 Chromium, 8/8 Kotlin/JVM — 258 unikatowych testów PASS; 50 zgodnych blob SHA. Pełny build aplikacji NOT_RUN; bez płatnych runnerów. |

## Kolejność domknięcia

1. Weryfikacja źródła, licencji i stanu repozytorium (`MIG-001`, `MIG-002`, `SEC-001`).
2. Import kompletnego drzewa źródeł do docelowego repo i porównanie SHA, bez uruchamiania płatnego CI (`MIG-003`).
3. Selektywny import autorskich modułów OMEGA-X po kontroli pochodzenia, licencji i sekretów (`MIG-004`, `SEC-002`).
4. Integracja RAG i testów regresyjnych; pełny build desktop (`RAG-001`, `RUN-001`).
5. Oddzielna ścieżka Android ARM64 i deterministyczna walidacja granic niedostępnej infrastruktury (`AND-001`).
6. Testy generacji i awarii z kontrolowanymi adapterami (`GPU-001`). Weryfikacja fizyczna i rzeczywiste wydanie są odrębnie rejestrowane, bez obowiązku powtarzania zaliczonych kryteriów symulacyjnych. Nie blokują zamknięcia inżynieryjnego.

Brak zielonego testu w tej tabeli nie jest równoznaczny z awarią; oznacza brak potwierdzonego dowodu w docelowym repozytorium.

## OMEGA-X v4 — przekazana specyfikacja rozszerzeń

Baza nadal 2.6.7 (nie 3.0.10). Wymagania muszą zostać zweryfikowane względem dostępnego drzewa, bez przyjmowania zgodności numerów plików lub zgłoszeń upstream.

| ID | Zakres | Stan |
|---|---|---|
| V4-I18N | UI, katalog, onboarding, persony PL/EN | IMPLEMENTED PARTIAL — polski domyślny, przełącznik PL/EN, migracja ustawień v22, nawigacja, fragmenty ustawień/onboardingu i nazwy person; 6 testów modułu PASS; katalog, pozostałe UI, pełny React/E2E otwarte |
| V4-ANDROID | Nazwa, zasoby PL, opcjonalne package ID oraz spójność release | IMPLEMENTED PARTIAL — rebranding poziomu 1 przez `runtime:android-brand` lub `runtime:build --android-brand`; 8 testów XML/kontraktu PASS, package ID zachowany, finalny APK i podpis NOT_RUN |
| V4-RAG | Natywna ingestia, SQLite-vec, embedding wielojęzyczny | IMPLEMENTED PARTIAL — lokalny proces ekstrakcji TXT/PDF/DOCX/XLSX poza WebView, Rust IPC na Linuksie; 7 testów rzeczywistych plików/procesu PASS. Parser Rust, sqlite-vec, embedding wielojęzyczny i Tauri E2E nadal otwarte |
| V4-VOICE | PL STT/TTS, segmentacja skrótów, zdalny voice z bramką | IMPLEMENTED PARTIAL — PL/EN w Whisper, Piper Gosia w pickerze, segmentacja skrótów, język systemowego TTS, bezpieczny temp audio; 4 testy TS PASS. Rzeczywiste STT/TTS, Android i zdalny Opus NOT_RUN/OPEN |
| V4-IPC | Zdarzenia postępu i telemetria zamiast pollingu | IMPLEMENTED PARTIAL — watch/rejestr Rust i Tauri Channel, EWMA 250 ms, ETA, odrzucanie spóźnionych zdarzeń; 3 testy TS PASS, 2 testy Rust NOT_RUN, web pozostaje przy pollingu |
| V4-GPU | KV-slot handoff, kompatybilna kwantyzacja, kontekst i narzędzia | IMPLEMENTED PARTIAL — kontroler CLI checkpointów KV z tożsamością modelu/scope i integralnością; 6/6 testów, lokalny HTTP z modelowanym serwerem. Rzeczywisty llama.cpp, integracja istniejącego Tauri IPC, automatyczny handoff i kwantyzacja OPEN |
| V4-SEC | Izolacja procesów na poziomie OS, PL sensitive patterns | IMPLEMENTED PARTIAL — Linux Bubblewrap, deny-by-default bez adaptera, ograniczony workspace i wejście; 3 testy Rust dodane, NOT_RUN; Windows/macOS/Android i PL Computer Control otwarte; brak gwarancji izolacji tenantów |
| V4-AST | Natywny indeks AST | IMPLEMENTED PARTIAL — rzeczywisty TypeScript Compiler API, indeks TS/JS i deterministyczny graf importów; 5/5 testów. Natywny Rust/Tree-sitter, LSP, aliasy i integracja repo_map OPEN |
| V4-THERMAL | Android thermal listener | IMPLEMENTED PARTIAL — Kotlin API29+, PowerManager, 1 Hz, histereza 15 s, minimum 1024 MiB, integracja Activity; dwa scenariusze JVM z modelowanym SDK i 8/8 regresji cyklu życia PASS. IPC admission i pomiar fizyczny OPEN |
| V4-MODELS | Lokalny katalog polskich modeli i neutralna ewaluacja PL/EN jakości | OPEN |
| V4-RELEASE | Kompilacja i testy całej aplikacji, APK | OPEN |

Dowody przyrostu V4-I18N / V4-ANDROID / V4-SEC: [OMEGA_V4_LOCALIZATION_SECURITY_EVIDENCE.md](OMEGA_V4_LOCALIZATION_SECURITY_EVIDENCE.md). Wszystkie trzy pozostają częściowe; bramki wydaniowe nie zostały zamknięte.

Dowody przyrostu V4-RAG / V4-VOICE / V4-IPC: [OMEGA_V4_RAG_VOICE_IPC_EVIDENCE.md](OMEGA_V4_RAG_VOICE_IPC_EVIDENCE.md).

Dowody przyrostu V4-GPU / V4-AST / V4-THERMAL: [OMEGA_V4_GPU_AST_THERMAL_EVIDENCE.md](OMEGA_V4_GPU_AST_THERMAL_EVIDENCE.md).

## Enterprise — odrębne rozszerzenie monorepo

[ENTERPRISE_ROADMAP.md](ENTERPRISE_ROADMAP.md) jest normatywnym rejestrem rozszerzenia. Pierwszy kompilator kontraktów grafu agentów (ENT-02) — 7/7 testów lokalnych PASS; bootstrap pnpm, PostgreSQL/pgvector i Redis — IMPLEMENTED PARTIAL, bez potwierdzonego uruchomienia kontenerów. Nie zastępuje ani nie usuwa pozycji V4.

Przyrost ENT-05/06/07: lokalnie testowana warstwa JWT/JWKS + HTTP PDP + AIM, 12/12 PASS; integracja realnych usług i bramek wykonawczych pozostaje otwarta. Rozszerzono Enterprise o ENT-18..30 (Integrated App, mobile agent, Codespace, Training Studio, koparki, Virtual Number i ODYN) — [specyfikacja](INTEGRATED_APP_SPEC.md), [dowody](OMEGA_ENT_AUTH_EVIDENCE.md).

Przyrost ENT-03/04/08: repozytorium pgvector, review_tasks, FlowProducer i worker Temporal; 16 nowych testów + 12 regresji PASS; rzeczywiste SDK/klaster NOT_RUN. [Dowody](OMEGA_ENT_EXECUTION_EVIDENCE.md), [nowe kontrakty architektury](ENTERPRISE_ARCHITECTURE_INCREMENT.md).

ENT-09/10/11: kontrolowany DAG runner, per-tool gate, adaptery search i gVisor; 17/17 testów nowego zestawu PASS, pełne integracje NOT_RUN. [Dowody](OMEGA_ENT_TOOL_RUNTIME_EVIDENCE.md). Rozszerzenie ustawień i ComfyUI: [specyfikacja](SETTINGS_OPTIMIZATION_SPEC.md), ENT-31/32.

ENT-12/15/16: ResourceArbiter, gradient context scheduler, AES-GCM SQLite checkpoints; 15 nowych + 17 regresji PASS, rzeczywisty SIGKILL po commit. [Dowody](OMEGA_ENT_RESOURCE_EVIDENCE.md). Nowe ENT-33..36: [media, remote access i licencje](ENTERPRISE_MEDIA_REMOTE_SPEC.md).

ENT-13/14/18: pierwszy lokalny web shell, 18 kafelków, workspace, AST inspector, typowany SDK/CLI i HTTP proxy; 9/9 lokalnych testów PASS, TS strict PASS, browser E2E BLOCKED. [Dowody](OMEGA_ENT_UI_EVIDENCE.md).

ENT-19/20/30: Kotlin mobile read-only, lokalny Codespace Git z weryfikacją SHA-256 i TypeScript AST App Builder; 11/11 testów Node PASS i Kotlin/JVM policy PASS. [Dowody](OMEGA_ENT_MOBILE_CODESPACE_BUILDER_EVIDENCE.md). Globalny GATE-09 niezaliczony.

ENT-21/22/23: przygotowanie danych SFT/LoRA/QLoRA offline, dwufazowe Mining Control, Twilio Virtual Number inventory/search/SMS adapter. 13/13 testów lokalnych PASS, live operations NOT_RUN; [dowody](OMEGA_ENT_TRAINING_MINING_TELECOM_EVIDENCE.md). GATE-09 PARTIAL.

ENT-37..40: zintegrowane cztery interfejsy (konwerter JPG/PNG/WebP, JSON/ENV/YAML, knowledge z adapterem pgvector, kalkulator + MCP). 16/16 testów lokalnych PASS, realny browser/DB/GPU E2E OPEN. [Dowody](OMEGA_ENT_EXTERNAL_INTEGRATIONS.md).

ENT-41/42/43: lokalny indeks wyszukiwania/filtrowania katalogów, poprawiona geometria skalowania iframe oraz deterministyczny algorytm podziału historycznego budżetu tokenów. 12 nowych testów i 5 regresji PASS w izolowanym środowisku Node, pełne GUI/Model Manager/Agent Registry E2E OPEN. [Dowody](OMEGA_ENT_CATALOG_VIEWPORT_CONTEXT_EVIDENCE.md).

ENT-44..46 Cloud Multi-Provider: zintegrowana, domyślnie wyłączona bramka siedmiu dostawców z bezpiecznym magazynem AES-GCM, HTTP OIDC/PDP, jednorazowymi zgodami i SSE przez localhost web proxy. 19 lokalnych testów PASS; brak live E2E i produkcyjnych kontroli kosztów. [Dowody](OMEGA_ENT_CLOUD_GATEWAY_EVIDENCE.md).

ENT-47..49: Awesome Workspace (10 referencji z uczciwymi statusami, launcher i CLI), bezpieczny benchmark Ollama na loopback ze źródłowymi metrykami oraz deterministyczny HTML/PDF exporter. 12/12 testów nowego przyrostu PASS, rzeczywisty Ollama, React/Tauri/Android, renderer cross-platform i pełne GUI E2E NOT_RUN. [Dowody](OMEGA_ENT_AWESOME_EVIDENCE.md).

ENT-44/46 QTA-01..10 (2026-11-21): atomowa rezerwacja dziennych limitów wywołań i maksymalnych tokenów odpowiedzi per tenant w prywatnym SQLite; brak limitów uniemożliwia uruchomienie aktywnego Cloud Gateway. Status API pokazuje wykorzystanie. Nowe testy 10/10 PASS (lokalny HTTP i syntetyczny provider), pełny backend i fizyczny dostawca NOT_RUN. Nie stanowi finansowego limitu kosztów. [Dowody](OMEGA_ENT_CLOUD_QUOTA_EVIDENCE.md). GATE-09 OPEN.

ENT-29 AUD-01..13 (2026-11-21): implementacja lokalnego dziennika etapów wykonania DAG i Agent Runtime z HMAC tenant-scoped oraz HTTP/SSE po OIDC/PDP. Zdarzenia nie przechowują promptów, wyników narzędzi ani prywatnego rozumowania. 13/13 testów lokalnych PASS; pełny backend/GUI/E2E i produkcyjny IdP/PDP/OTel NOT_RUN. [Dowody](OMEGA_ENT_OBSERVABILITY_EVIDENCE.md). **ENT-29 PARTIAL, GATE-09 OPEN.**

ENT-29/APX-01..04: `apps/web/serve.mjs` proxy same-origin dla API audytu i SSE, limit 4 KiB wejścia, tylko loopback, bez forwardowania cookies. 4/4 nowe testy PASS, 17/17 razem z AUD; pełny web build/E2E nadal NOT_RUN. [Dowody](OMEGA_ENT_OBSERVABILITY_EVIDENCE.md). ENT-29 PARTIAL, GATE-09 OPEN.

ENT-50 (2026-11-21): Awesome GFlow MCP / Vertex Veo — oficjalny endpoint Google Cloud `predictLongRunning`, `fetchPredictOperation` przez domyślnie wyłączoną bibliotekę, Master Prompt JSON, lokalny MCP kompilacji, per-tenant SQLite idempotency i limity, bez nieudokumentowanych prywatnych endpointów Google Flow. Testy GF-01..21 21/21 PASS (mock HTTP + prawdziwe SQLite/MCP subprocess). Produkcyjny OAuth/SSO, zgoda operatora, Flow GUI, realny Veo E2E, pakowanie Android, tożsamości referencyjne, extend/upscale pozostają OPEN. [Dowody](OMEGA_ENT_GFLOW_EVIDENCE.md). ENT-50 PARTIAL; GATE-09 OPEN.

ENT-51 (2026-11-21) — OMEGA Omniverse Android Foundation: bezpieczny dwufazowy Kotlin/JVM Memory Lease Broker (zintegrowany z OmegaThermalMonitor), weryfikacja wolnej pamięci i stanu termicznego przed rezerwacją, polityka agentowa CaMeL-inspired (quarantined=zero tools, taint/readers/capabilities), adapter istniejącego MobileAgent, aktualizacja instalatora overlay tylko dla kryptograficznie rozpoznanych wersji. Nowe testy MEM-01..10, CAM-01..06, zgodność starego MobileAgent i modelowany monitor Android: PASS lokalnie. Android SDK/NDK, Rust/Kani, JNI, realny S24, fizyczne modele GPU/NPU, FGS i pełna regresja Python/JVM NOT_RUN. **ENT-51 PARTIAL; GATE-09 OPEN.** [Dowody](OMEGA_OMNIVERSE_ANDROID_ENT51_EVIDENCE.md).

ENT-51/PSZ-01..10: rzeczywisty parser ELF64 EM_AARCH64/PT_LOAD i offsetów ZIP przeprowadza preflight 16 KiB na APK/AAB w `scripts/verify_android_pagesize.py` (AAB nie ma PASS aż do weryfikacji APK). 10/10 testów deterministycznych na syntetycznych ELF/ZIP PASS. Prawdziwy APK z NDK r28+ i fizyczny Android NOT_RUN. [Dowody](OMEGA_OMNIVERSE_ANDROID_ENT51_EVIDENCE.md). ENT-51 PARTIAL, GATE-09 OPEN.

ENT-52 (2026-11-21) — in-process Dual-GGUF Android lifecycle orchestration: dodano `OmegaNativeModelCoordinator` i adapter do istniejącego `OmegaThermalMonitor`. Natywny model przyjmowany dopiero po rezerwacji, a ofiary zwalniane fizycznie przed zatwierdzeniem nowej dzierżawy; awarie częściowego ładowania i niepewnego unload pozostawiają konserwatywną rezerwację. Wstępna walidacja GGUF w prywatnym katalogu i przekazanie jednego deskryptora pliku. NMC-01..10: 10/10 PASS w kotlinc/JVM, adapter kompiluje się na stubach Android API. Realne JNI/llama.cpp, Kani/Rust, fizyczny S24 Ultra, całkowita regresja Kotlin/Python, APK/AAB 16 KB NOT_RUN. [Dowody](OMEGA_ENT52_DUAL_GGUF_LIFECYCLE_EVIDENCE.md). **ENT-52 PARTIAL; GATE-09 OPEN.**

ENT-53 (2026-11-21) — in-process C++20/JNI llama.cpp Dual-GGUF loader: native RAII model/context per slot, dynamic JNI bridge `NativeLlamaEngine`, `ParcelFileDescriptor.dup` Android adapter held in separate gated native module, Android-only CMake pins upstream llama.cpp `418fe97b5f01...` and 16 KiB ELF alignment. Host `clang++ -Wall -Wextra -Werror` + ASan/UBSan lifecycle 9/9 PASS, real Kotlin/JNI-host smoke with fake llama 8/8 PASS. ARM64 NDK/Gradle, actual model load+decode, physical S24, app integration, bundled `.so`, full security E2E NOT_RUN. [Evidence](OMEGA_ENT53_LLAMA_JNI_EVIDENCE.md). **ENT-53 PARTIAL; GATE-09 OPEN.**

ENT-54 (2026-11-21) — native generacja tokenów `llama.cpp` przez przypięte API `llama_batch_ext` + `llama_process`: dwa niezależne konteksty, limitowane prefill/decode, restart KV na żądanie, per-slot cancellation, zabezpieczony UTF-8 przez JNI ByteArray, błędy ContextFull/BackendError; opcjonalny fail-closed instalator Android Tauri `scripts/install_android_llama.py` z pin SHA, rollback i blokadą współbieżności, Gradle `externalNativeBuild` + NDK r28 arm64. Testy lokalne: C++ RAII 9/9, generacja C++ 10/10, JNI lifecycle 8/8, JNI generacja 8/8, instalator 8/8; kontrakt Kotlin broker+JNI kompiluje się na atrapach API. Prawdziwy `llama.cpp` + model GGUF, NDK build, 16 KB APK/ELF, fizyczny S24, GPU/NPU, streaming UI i pełny E2E **NOT_RUN**. [Dowody](OMEGA_ENT54_GENERATION_AND_ANDROID_INSTALL_EVIDENCE.md). **ENT-54 PARTIAL; GATE-09 OPEN.**


## Ω-INT-001 — Utrwalona integracja referencyjnych silników (2026-11-23)

Stan: **IMPLEMENTED + HOST-TESTED / PARTIAL INTEGRATION**. Bazowy commit poprzedzający przyrost: `86013e4f5e85dcd12ab1d9925fdfc0d529a9edcb`. Katalog `overlays/omega-integrations/` zawiera 12 izolowanych, przypiętych SHA-256 pakietów źródłowych z wcześniejszych specyfikacji. Uruchamialny most `bridge.mjs` łączy **Aether Studio + P10 Cinema/Cutscenes**: wspólny plan projektu, kontrolę praw do zasobów, grafy narracyjne, manifesty scen, adaptacyjny plan muzyczny i blokadę wydania bez dowodów. Komenda `npm run test:omega-integrations` weryfikuje wszystkie pakiety i most.

Weryfikacja hostowa przed zapisem: 14/14 zestawów PASS (`overlays/omega-integrations/LOCAL_VERIFICATION.json`); hash-lock `SOURCE_LOCK.json`, manifest integracji `INTEGRATION_MATRIX.md`. Trwała izolacja: nie zmieniać przypiętego upstream. **Wciąż NOT_INTEGRATED_WITH_APP:** P09 Firefly, QFV, ATM, OTCM, AETHR, Inference Router, Mobile, Attention/PEFT, HAEE, OmegOS — kod referencyjny dostępny w repo, brak połączenia z runtime. Nie testowano natywnego Androida, renderera, GPU, E2E ani wydania produktu. GATE-09: **BLOCKED**, nie domykać pozornie.


### Ω-INT-002 — Wykonywalny most P09 Firefly Elements ↔ QFV (2026-11-23)

Stan: **IMPLEMENTED / HOST TESTED / PRODUCTION PARTIAL**. `overlays/omega-integrations/media_bridge.py` uruchamia rzeczywiste referencyjne `ElementRegistry` i `VideoPrompt` z P09 oraz `FieldDeformer` QFV w jednym bezsieciowym procesie CPU, na jawnie autoryzowanych asset refs; `@mentions` i 3D wektory zachowują kontrakt. Bramka ogranicza wejście do 512 KiB, siatkę do 1000 wierzchołków, 64 emitery i czas deformacji do 5 s; na błędnych typach fail-closed bez uruchamiania renderera. 15 nowych testów `tests/test_media_bridge.py` (w tym reprodukcja błędu malformed URI, RED→GREEN), 15/15 zestawów lokalnych PASS. `npm run media:preview < examples/media-preview.json`. Wciąż nie jest to UI, renderer wideo, sprzętowy QFV, ani fizyczne Android E2E. GATE-09: **BLOCKED**.


### Ω-INT-003 — Inference Gateway + Mobile resource admission (2026-11-23)

**IMPLEMENTED / HOST TESTED / PRODUCTION PARTIAL.** `overlays/omega-integrations/compute_bridge.py` łączy rzeczywiste referencyjne selektory `reference/inference_router.py` i `reference/runtime_policy.py`. Sprawdza spójność tenant/principal, identyczny lease RAM, tryb OFFLINE/HYBRID/CLOUD_HPC, pozwolenia cloud, zdrowie i przypięcie wersji backendu, termikę/baterię oraz brak zdalnej transmisji PRIVATE/RESTRICTED. Przy lokalnej decyzji nie dokonuje ukrytej migracji do chmury. 17 nowych testów `tests/test_compute_bridge.py`, reprodukcja malformed runtime inventory RED→GREEN. Łącznie 16/16 lokalnych zestawów PASS. Uruchomienie demonstracji: `npm run compute:plan`. **NOT_RUN** rzeczywista inferencja modelu, Telemetry Android, GPU/NPU, sieć, produkcyjna autoryzacja grantów. Wykonany selektor zwraca wyłącznie plan `ROUTE_PLAN_ONLY`; GATE-09 **BLOCKED**.


### Ω-INT-004 — OTCM → ATM → OmegOS knowledge/proof gateway (2026-11-23)

Stan: **IMPLEMENTED + HOST TESTED / PRODUCTION PARTIAL**. `overlays/omega-integrations/knowledge_bridge.py` wykonuje rzeczywisty odczyt OTCM (ephemeral SQLite), interpretuje świadectwa przez czterowartościową logikę ATM i waliduje żądanie dowodu za pomocą dostarczonego JSON Schema OmegOS. **Żadnego** uruchomionego solwera, dowodu formalnego, trwałej bazy OCX ani automatycznie autoryzowanej akcji. Sprzeczne świadectwa zachowują status BOTH; bramka pozostaje DEFERRED, nawet jeśli brak konfliktu i nie ma sprawdzonego dowodu. 14 nowych testów; RED→GREEN dla tenanta z białymi znakami i niedozwolonego odwzorowania przyszłej daty w ATM; 17/17 lokalnych zestawów PASS. Demonstracja: `npm run knowledge:reconcile`. GATE-09 **BLOCKED**.


### Ω-INT-005 — Attention/PEFT → HAEE → signed .oxa experiment artifact (2026-11-23)

Stan: **IMPLEMENTED / HOST-TESTED / PRODUCTION PARTIAL**. `overlays/omega-integrations/experiment_bridge.py` wykonuje prawdziwy referencyjny Attention planner, waliduje eksperyment HAEE przez JSON Schema, weryfikuje zgodność tenantów, budżetów i jawnych zezwoleń egress/cloud oraz używa rzeczywistego AETHR OXA1 do podpisania **artefaktu DATA**, nie modelu wykonywalnego. `verify_signed_plan` przyjmuje zewnętrzny klucz Ed25519 i ponownie weryfikuje hash planu. 20 nowych testów RED→GREEN + regresja; **18/18 lokalnych zestawów PASS**, szczegóły `LOCAL_VERIFICATION.json`. CLI `npm run experiment:plan` korzysta z efemerycznego testowego klucza, bez trwałej tożsamości i bez wydania kosztów chmurowych. Wynik: `PLAN_ONLY_NOT_TRAINED`; **nie** wykonano treningu GPU, fine-tuningu, eksperymentów HAEE/DGM, budowy runtime, oceny modeli czy E2E. GATE-09 **BLOCKED**.

## 2026-11-25 — przyrost integracyjny bez kompilacji

**Polityka:** wyłącznie `main`, bez kompilacji finalnej, APK, publikacji i płatnej infrastruktury do dyspozycji operatora. Dowody: [OMEGA_IMPLEMENTATION_2026-11-25.md](OMEGA_IMPLEMENTATION_2026-11-25.md).

| ID | Zmiana kodu w repozytorium | Status i niezamknięte kryterium |
| --- | --- | --- |
| RUN-001 | `scripts/runtime-entry.mjs`: wybór przypiętego upstream albo zweryfikowanego staging oraz przekierowanie skryptów `package.json` | IMPLEMENTED PARTIAL; full app build NOT_RUN |
| Ω-INT-001 | Aether/P10 z istniejącego `bridge.mjs` do lokalnego Enterprise API i PL/EN GUI | IMPLEMENTED PARTIAL; engine adapter niepodłączony |
| Ω-INT-002 | QFV/P09 CPU reference z istniejącego Python bridge do GUI/API przez bounded subprocess | IMPLEMENTED PARTIAL; render i GPU NOT_RUN |
| Ω-INT-003 | `compute_cli.py`: offline-only Mobile/Inference Gateway policy + lokalna karta UI | IMPLEMENTED PARTIAL; telemetria i realny backend niezweryfikowane |
| Ω-INT-004 | `knowledge_cli.py`: OTCM/ATM reconciliation z wyraźnym `NO_CHECKED_PROOF` | IMPLEMENTED PARTIAL; persistence i formal checker OPEN |
| Ω-INT-005 | `experiment_cli.py`: Attention/HAEE planning bez trenera, klucza i chmury | IMPLEMENTED PARTIAL; trening, podpis i OXA release OPEN |
| V4-MODELS | GGUF header scanner GUI, lokalny rzeczywisty protokół ewaluacji PL/EN z punktacją exact-match | IMPLEMENTED PARTIAL; rzeczywiste wagi i referencyjny benchmark NOT_RUN |
| DEV-001–012 | 7 bazowych + 15 rozszerzonych realnych operacji offline w GUI/MCP/local API, razem 22 | IMPLEMENTED PARTIAL; Rust core, 200+, usługi sieciowe i Android adapter OPEN |
| ENT-54 | JNI native token-by-token byte sink i Kotlin UTF-8 incremental decoder | IMPLEMENTED PARTIAL; testy natywne, Android/Tauri IPC i fizyczna inferencja NOT_RUN |
| AND-001 / ENT-52–53 | Zachowane istniejące Android ARM64, dual GGUF, memory admission i JNI | PARTIAL; fizyczne ABI i E2E NOT_RUN |
| V4-RAG, V4-VOICE, V4-AST | Wcześniejsze nakładki pozostają; nie zostały domknięte w tym przyroście | PARTIAL / OPEN |
| V4-RELEASE / GATE-09 | Nie wykonano builda finalnego ani dystrybucji | **BLOCKED** zgodnie z wstrzymaniem kompilacji |

Lokalna, izolowana macierz testów JS/HTTP/IPC wykonała **59/59 PASS** (adaptery z kontrolowanymi źródłami zależności i odpowiedziami, nie pełny checkout). Dodatkowe 15 narzędzi offline: **6/6 PASS**, dispatcher/MCP rozszerzony: **17/17 PASS** w weryfikacji celowanej. Testy `tests/native` z nowymi asercjami JNI pozostają **NOT_RUN**. Odbioru produkcyjnego z powyższych wyników nie wolno wywodzić.

### 2026-11-26 — DEV cURL literal-body and command safety

DEV remains **IMPLEMENTED PARTIAL**. NET-06..08: RED 3 FAIL / GREEN 8/8 PASS (including 5 existing tests); NET-09 native loopback contract PASS. Generator disables implicit curl configuration and URL globbing, restricts protocols, preserves literal `@` bodies and rejects NUL. Full DevSuite, GUI/MCP regression and global GATE-09 remain OPEN. [Evidence](OMEGA_DEV_CURL_SECURITY_2026-11-26.md).

### 2026-11-27 — ENT-49 / PDF launcher integration
Added PDF Reports tile, navigation mount, build asset mapping, static allowlist and HTTP dispatch to the existing offline PDF renderer. Catalog now declares 33 tiles / 19 available entries. PDF-WIRE-01..04: static source checks RED 0/4 then GREEN 4/4. PDF-HTTP-01..06: one native Node test with six HTTP cases against the exact existing handler and real ReportLab 4.4.9, PASS; deterministic PDF bytes, origin rejection, schema rejection, wrong method and oversized body. Test source blob 4afc92e964aae76fb9da2ee5b402efc5f73003e6; native log SHA-256 f29f7c49cca5137acaaa62dd16880e0c26992f4d58032437bbf3caa210e7c79c. Environment Linux, Node 22.16.0; GitHub connector used, full checkout unavailable (DNS), Rust absent. Command: `node --test test/pdf-local.integration.mjs` from Enterprise root. Full web build, launcher browser E2E, Android, signing and whole-product GATE-09 remain OPEN. See [evidence](OMEGA_ENT49_PDF_WIRING_2026-11-27.md).

### 2026-11-27 — local text chat / ENT-12/18
Added bounded multi-turn loopback chat route, session UI and launcher wiring (33 catalog entries, 20 enabled in source). 4 new HTTP/model-fixture tests and 4 model-eval regression tests PASS. Browser syntax PASS; isolated Chromium navigation blocked by environment policy. Full build/model inference NOT_RUN. No streaming, persistent history, RAG, vision, tool calls or resource-broker integration yet. ENT-12/18 remain PARTIAL; GATE-09 OPEN. [Evidence](OMEGA_LOCAL_CHAT_2026-11-27.md).

### 2026-11-27 — ENT-21 / local training dataset UI
Integrated existing deterministic dataset preparation into launcher (33 entries, 21 enabled); local-only JSONL upload/paste, 5–40% evaluation split, export train/eval/manifest, no execution of training. TRWEB-01..04 native HTTP PASS against exact existing dataset source; UI syntax PASS, full build/browser E2E NOT_RUN. ENT-21 PARTIAL; GATE-09 OPEN. [Evidence](OMEGA_ENT21_TRAINING_UI_2026-11-27.md).

### 2026-11-27 — ENT-29 / operations audit UI
Integrated read-only authenticated audit list UI with existing same-origin proxy. 33 entries, 22 enabled. OPWEB-01..05 + TRWEB-01..04 regression 9/9 PASS; actual HMAC SQLite and HTTP, modelled external IdP/PDP, no UI browser execution. ENT-29 PARTIAL, GATE-09 OPEN. [Evidence](OMEGA_ENT29_OPERATIONS_UI_2026-11-27.md).

### 2026-11-27 — local artifact storage / ENT-16, ENT-18
Added opt-in single-operator loopback file vault with AES-256-GCM payloads, SHA-256 content IDs, immutable deduplication, list, download and confirmed deletion; 4 MiB/file, 64 MiB logical data, 128 entries. 33 catalog entries, 23 wired. STOR-01..04 native SQLite/HTTP PASS. Full web build/browser E2E, tenant-scoped shared storage, key rotation, backup and cloud sync remain OPEN. Metadata is not encrypted; local mode is not enterprise authentication. [Evidence](OMEGA_LOCAL_STORAGE_2026-11-27.md).

### 2026-11-27 — local Photo Studio / ENT-12, ENT-18
Added offline 8-bit sRGB raster corrections (exposure, contrast, saturation, artistic warmth, monochrome), preview/export, raster header preflight; uses existing raster signature module. 33 launcher entries, 24 wired. PHOTO-01..04 native Node PASS, PHOTO-05 isolated real Chromium PNG decode/adjustment/download PASS; storage regression 4/4 PASS. JPEG/WebP header tests only, full launcher E2E/build NOT_RUN, RAW/ICC/16-bit/tiled, advanced editing and AI open. [Evidence](OMEGA_PHOTO_STUDIO_2026-11-27.md).

### 2026-11-27 — Audio Studio / local PCM16 WAV editing
Added bounded local WAV import, trim, gain, peak normalization and export; wired launcher, build and static allowlist (25/33 entries wired). AUD-01..04 native Node PASS; AUD-05 actual FFmpeg-generated stereo WAV edited by production code and decoded successfully, 48 kHz / 0.100 s. Full browser/launcher/build, STT/TTS, music generation and non-PCM16 codecs remain OPEN. [Evidence](OMEGA_AUDIO_STUDIO_2026-11-27.md).

### 2026-11-27 — ENT-22/23 concurrent approval safety
Fixed reproducible TOCTOU on both command and SMS approval after asynchronous policy checks. Recheck pending object identity, state, deadline and principal immediately before synchronous reservation; deny duplicate or expired confirmation. MINE-RACE-01..03 and PHONE-RACE-01..03 RED 2/6, GREEN 6/6 PASS (deterministic transport fixtures). No hardware command or SMS sent. Durable cross-process idempotency, live provider, UI and full suite OPEN. [Evidence](OMEGA_ENT22_23_APPROVAL_RACE_2026-11-27.md).

### 2026-11-27 — ENT-22/23 read-only service panels
Mining telemetry and Twilio owned/available number list wired into launcher (27/33 entries), authenticated through existing OIDC/Permit with explicit read permissions and private operator config. SREAD-01..03, SCFG-01..03 and RACE regression 12/12 PASS on local HTTP and deterministic external-service adapters. No write, purchase, call or SMS routes; no physical provider requests. Full build/browser/live provider and durable command execution OPEN. [Evidence](OMEGA_ENT22_23_READ_UI_2026-11-27.md).

### 2026-11-27 — Game Studio / playable Aether narrative
Reused existing Aether narrative compiler and transition evaluator by extracting browser-safe modules without changing their bodies. Added bounded scenario contract, text playtest with conditional choices, state effects, endings, reset and JSON scenario/trace export; launcher wiring 28/33 entries. GAME-01..06 native Node PASS; GAME-07 actual isolated Chromium DOM playtest and download PASS. Full existing Aether suite and whole web build not run; AAA engine, 3D assets, game packaging and full launcher E2E remain OPEN. [Evidence](OMEGA_GAME_STUDIO_2026-11-27.md).

### 2026-11-27 — Image AI / local ComfyUI bridge
Added operator-configured fixed SD checkpoint text-to-image workflow, bounded parameters, isolated Python subprocess invoking existing runtime_control.py render, same-origin HTTP, PNG download and SHA-256 verification; launcher 29/33 wired. IMG-01..04 PASS on actual Node/Python process and HTTP boundaries with controlled fixtures. Existing ComfyUI runtime and actual model inference were not executed in this increment; GPU cancellation, GPU admission, browser E2E and complete build remain OPEN. [Evidence](OMEGA_IMAGE_AI_2026-11-27.md).

### 2026-11-27 — Video Studio / native FFmpeg MP4 editing
Added local MP4 H.264/AAC trim, resize, mute/audio retention and export, fixed FFmpeg/ffprobe arguments with bounded input/output and process deadlines, UI and API. 30/33 launcher entries wired. VID-01..04 PASS incl. actual FFmpeg and HTTP-to-FFmpeg audio-preserving export; IMG-01..04 regression PASS (8/8 combined). Full browser/build/AI video generation, OS decoder sandbox and Android packaging remain OPEN. [Evidence](OMEGA_VIDEO_STUDIO_2026-11-27.md).

### 2026-11-27 — ODYN Ω and Agents Market / signed local catalog
Shared Ed25519-verified, time-bounded operator-local catalog with strict record schemas, version uniqueness, declared lifecycle/license/artifact hash and price; read-only HTTP and two launcher views (32/33 wired). REG-01..04 native crypto/file/HTTP PASS. No actual artifact/certificate validation, payment, distribution, native agent lifecycle or execution. ENT-24/27 PARTIAL; ENT-25/26/28 remain OPEN. No full build/browser E2E. [Evidence](OMEGA_AGENT_CATALOG_2026-11-27.md).

### 2026-11-27 — Mobile Agent / opt-in host probe
Wired local web view to existing runtime_control.py android-probe via bounded Python process and same-origin HTTP, operator opt-in and explicit UI approval. ABI and available RAM of server host only, no verified battery/thermal, no workload admission. MOBWEB-01..03 native process/HTTP tests PASS with fixture probe. Launcher 33/33 entries wired in scoped implementations; this is not roadmap completion. No physical Android or full app build. ENT-19 PARTIAL, GATE-09 OPEN. [Evidence](OMEGA_MOBILE_HOST_STATUS_2026-11-27.md).

### 2026-11-27 — OMEGA Studio Ultimate integration (OMS)
Imported three original Apache-2.0 domain modules and package initializers from uploaded Omega-Studio-main.zip, pinned upstream 7782aae4c9a59d911bbb56df6fd427979ca39cb9. Added bounded local Python/HTTP adapter and common launcher entry for agent DAG, rational AV timebase, memory-aware tile planning. OMS-01..04 native process/HTTP PASS; 34/34 scoped launcher entries wired in source. Full source transfer and runtime integration (CI/CD, Game Factory, model management, Android, native code, actual render/execution) remain OPEN. No old APK or backup executable imported. [Evidence](OMEGA_STUDIO_INTEGRATION_2026-11-27.md).

### 2026-11-27 — OMS GeoDepth geometry integration
Imported original Apache-2.0 GeoDepth geometry contract from Omega Studio, added bounded camera intrinsics, crop/resize and backprojection operation to existing Python bridge and Studio selector. GEO-01..05 native subprocess tests PASS (including regression of DAG/timebase/tiles). Geometry uses supplied depth with arbitrary scale, not verified measurement or inference. HTTP/GUI/full build not rerun in this increment. [Evidence](OMEGA_STUDIO_GEOMETRY_2026-11-27.md).

### 2026-11-27 — OMS C2/AST
Original C2 blending and AST Resonator imported; bounded numeric strip blend and structural Python source comparison available through existing Studio API and selector. 7/7 focused Python tests and 1/1 native HTTP test PASS. Optional NumPy pinned for blend. Full-image stitching, semantic verification, browser E2E and full build OPEN. [Evidence](OMEGA_STUDIO_C2_AST_2026-11-27.md).

### 2026-11-27 — OMS checkpoint audit / LoRA
Imported original Safetensors Guard parser and Pareto LoRA structural audit; POSIX dirfd-based read-only adapter for an operator-controlled model directory, optional SHA-256 and existing Studio HTTP/selector. CKPT-01..06 real filesystem tests, CKPT-07 native HTTP including timeline regression PASS. Header limit 1 MiB/8192 tensors, structural inspection up to 128 GiB, SHA-256 up to 64 MiB; limits not large-model benchmarks. No model load, merge or base compatibility verification. Full build/browser and other platforms OPEN. [Evidence](OMEGA_STUDIO_CHECKPOINT_AUDIT_2026-11-27.md).

### 2026-11-27 — OMS Adaptive CI / CI Singularity
Imported original CI approval gate and hardened Adaptive CI syntax compiler (`-I -S` to prevent workspace module shadowing). New approved disposable Python source snapshot operation, SHA-256 manifest, local compiler and explicit PASS/FAIL; 16 files/24 KiB, 3s compiler deadline, no source execution. CI-01..05 native Python and CI-06 real HTTP PASS, original module shadowing regression reproduced. Full repo runner, tests/build/deploy orchestration, durable approvals, OS sandbox, full GUI and release OPEN. [Evidence](OMEGA_STUDIO_LOCAL_CI_2026-11-27.md).

### 2026-11-28 — OMS Code Swarm / MCP Registry validation
Imported original Code Swarm, SwarmCoordinator, syntax repair dependency (not exposed) and MCP Registry from pinned Omega Studio. Fixed valid comments-only AST rejection. Added bounded static analysis and disposable configuration validation through Studio selector and HTTP. SW-01..04/MCP-01..03 Python and SW-MCP-HTTP native PASS (8/8). No source or MCP command execution, live endpoint connection, durable registry, self-repair or security certification. Full build/browser/E2E and GATE-09 OPEN. [Evidence](OMEGA_STUDIO_CODE_MCP_2026-11-28.md).

### 2026-11-28 — OMS Holographic Memory Weaver
Imported and hardened original block-index and bounded-reader components. Persistent local SQLite index for one operator-configured private memory.bin; verified reads, explicit approval, bounded input, cooperative process lock, no mmap truncation risk in the new reader. MEM-01..07 native file/SQLite PASS. Studio selector/bridge/runner wired in source; HTTP/browser/full build NOT_RUN. All 13 prioritized OMS components now have scoped source integrations, not full functional completion. No virtual RAM, neural memory or authenticated index claim. [Evidence](OMEGA_STUDIO_MEMORY_2026-11-28.md).

### 2026-11-28 — persistent local Image AI queue
Implemented an independent bounded FIFO job lifecycle after reviewing Android-AI-Studio (no clear source license, no copied source). Node SQLite transactions, UUID idempotency, explicit run/cancel/unknown acknowledgement, retained PNG/SHA-256, unknown after failure or expired running claim, same-origin HTTP and Image AI panel. Direct image route denied when queue mode configured. IQ-01..07 PASS (real SQLite/HTTP; controlled renderer fixture). No background worker, actual GPU inference, remote status reconciliation, retention/deletion, encryption, multi-tenant auth, browser E2E or full build. ENT-32/33 and GATE-09 remain OPEN. [Evidence](OMEGA_IMAGE_QUEUE_2026-11-28.md).


### 2026-11-28 — unified image/video queue, ComfyUI workflow registry and GPU workers

Added opt-in local SQLite queue with immutable SHA-256 workflow versions, CLI-managed logical GPU workers, declared VRAM best-fit FIFO, durable reservation/fencing and UNKNOWN quarantine. Bounded ComfyUI prompt/history/view adapter and PL/EN Video Studio panel; legacy direct image render disabled in media mode. MQ-01..06 native SQLite and HTTP contract tests 6/6 PASS, CLI persistence smoke PASS. MP4 fixture structural only; actual GPU/model/image execution, full web build/browser E2E, remote reconciliation, migration, retention and tenant isolation OPEN. ENT-32/33 PARTIAL, GATE-09 OPEN. [Evidence](OMEGA_MEDIA_QUEUE_2026-11-28.md).


### 2026-11-28 — MEDIA-12 / MEDIA-16: automatic dispatch and read-only history recovery

Added opt-in local scheduler CLI, atomic FIFO claimNext, bounded per-process parallelism, signal shutdown and durable quarantine; GET-only successful-history recovery with transactional state recheck. MS-01..05 and MQ-01..06 regression: 11/11 PASS; CLI startup/SIGTERM smoke PASS. No automatic retries or failed/absent-history release. MEDIA-12 implemented/scoped tested, MEDIA-16 partial; live GPU, full build, browser E2E, telemetry and remaining media milestones OPEN. [Evidence](OMEGA_MEDIA_SCHEDULER_2026-11-28.md). GATE-09 OPEN.


### 2026-11-28 — MEDIA-13–17: managed GPU operations

Added telemetry-aware local admission (VRAM, optional thermal data, idle backend), four-family API graph preflight and durable registration, prompt-correlated WebSocket progress to CLI, GET-only queue/history diagnosis, and operator-managed OpenSSH loopback tunnel configuration. MO-01..10 targeted 10/10 PASS using isolated exact module sources and exact queue class prefix; actual SQLite, HTTP and WebSocket host tests, no live GPU. MEDIA-13–17 PARTIAL: physical sensor data, real model graphs/weights, UI progress, automatic reconciliation, live authenticated SSH and complete regression/build remain OPEN. No deployment or paid service. [Evidence](OMEGA_MEDIA_OPS_2026-11-28.md). GATE-09 OPEN.

### 2026-11-28 — MEDIA-18–22: retention, graph editing, actual Wan reference, progress, supervision

Added explicit terminal-job purge with SQLite UUID tombstones; queued-only legacy copy using original image graph builder; local API-graph scalar editor/import/export; bounded installed-model inventory; byte-exact MIT Wan example + provenance; persisted managed-runner progress and Video Studio GPU Command Center; opt-in GET-only success-recovery supervisor. M18/M19/M20/M21/M22 targeted tests 8/8 PASS on isolated exact modules (native SQLite and loopback HTTP; queue/migration/recovery interfaces modeled); new CLI/browser syntax PASS. Full application integration test, actual migration, hardware/model inference, topology editing, browser streaming, automatic failed-job release, other model graphs, secure erase, full build and regression OPEN. ENT-32/33 PARTIAL, GATE-09 OPEN. [Evidence](OMEGA_MEDIA_MAINTENANCE_2026-11-28.md).

### 2026-11-28 — ENT-31–34: engine policy, strict ComfyUI admission and local voice

Added validated private operator GPU/voice profile, local read-only settings and voice API, strict intended-backend graph preflight (links, types, enum and ranges), managed scheduler policy cap and repeated admission before submission; Audio Studio PL/EN TTS/STT panel. EP-01..05 5/5 PASS with native Node HTTP, real eSpeak PCM WAV, modeled ComfyUI and STT service. Browser module syntax PASS. Full checkout blocked by DNS; source wiring not end-to-end tested; actual STT model, real GPU/model execution, complete settings UI, WebRTC, TURN, distributed quotas and build OPEN. ENT-31–34 PARTIAL, GATE-09 OPEN. [Evidence](OMEGA_ENT31_34_ENGINE_VOICE_2026-11-28.md).

### 2026-11-29 — ENT-35–38: device read proof, manifest inventory, PDF export and strict JSON

Added opt-in signed device/resource read gate (Ed25519, nonce replay defense, OIDC/PDP wiring, durable revocation/audit), direct dependency inventory CLI, local raster-to-PDF export, strict JSON and deterministic serialization/JSON Pointer. Seven isolated host tests PASS; actual JPEG rendered from exported PDF by Poppler and pixel verified. Source integration via pinned edits, full build/E2E NOT_RUN. ENT-35–38 PARTIAL; no complete SBOM, PKCE, actual remote connection or HEIC/SVG/PDF input. [Evidence](OMEGA_ENT35_38_DEVICE_TOOLS_2026-11-29.md). GATE-09 OPEN.

### 2026-11-29 — ENT-39–42: ranked knowledge, business quoting, common catalogs and viewport

Implemented bounded BM25 exact-token Polish-folded ranking and cited untrusted retrieval, pinned browser source integrity check, integer project quote with actual MCP stdio tool, shared model/agent catalog adapters and bounded UI paging, orientation-aware logical preview with nominal DPR reporting. KN/BZ/CA/VP tests 9/9 PASS on exact isolated modules including real MCP subprocess and legacy rate contract. Existing pgvector ingestion unchanged, no semantic query or actual browser/device integration test. ENT-39–42 PARTIAL; full build/regression OPEN. [Evidence](OMEGA_ENT39_42_KNOWLEDGE_BUSINESS_CATALOG_2026-11-29.md). GATE-09 OPEN.

### 2026-11-30 — ENT-43–46: context/cloud security hardening

Added shared context cancellation/deadline, explicit provider-model allowlist, revalidation after asynchronous authorization, bounded master-key read and POSIX descriptor/link protections, SSE backpressure and output/deadline/expiry guards. Exact isolated source and existing context regression: 12/12 PASS (7 new + 5 legacy), native SQLite/crypto/HTTP with controlled provider and PDP. Enabled cloud executable now requires OMEGA_CLOUD_ALLOWED_MODELS; start wiring and full build NOT_RUN. Existing AGENTS.md retained; no requirement marked DONE, ENT-43–46 PARTIAL; remaining scope and earlier gates not closed. [Evidence](OMEGA_ENT43_46_CLOUD_HARDENING_2026-11-30.md). GATE-09 OPEN.

### 2026-11-30 — powrót do pierwszego otwartego wymagania MIG-003

Zgodnie z poleceniem operatora wstrzymano dalszą sekwencję ENT-47–54. MIG-003 pozostaje jedynym aktywnym punktem w trybie Single-Task Lock. Ponowne porównanie upstream, przypiętego indeksu i drzewa stage potwierdza 1110/1112, bez rozbieżności. Naprawa importu binariów (8/8 lokalnych testów PASS) nie zastępuje dwóch oryginalnych plików. Brak danych nie jest kryterium modelowalnym. Nie oznaczono MIG-003 jako DONE. [Raport](OMEGA_MIG003_RECOVERY_2026-11-30.md). GATE-09 OPEN.

### 2026-12-01 — MIG-003: binarny transport HTTPS i regresja odzyskiwania

Dodano `restore-remote` do istniejącego mechanizmu odzyskiwania, bez klonowania upstream i bez dowolnego URL. Odczyt tylko dwóch przypiętych plików z oryginalnego repozytorium autora; rozmiar i Git blob SHA, wspólny deadline, odmowa przekierowań, ponowna walidacja przed publikacją. 8 nowych testów oraz 8 regresji lokalnych Git PASS (16/16). Ponowna metadana upstream/index/stage: 1110/1112. Rzeczywiste pobranie zablokowane EAI_AGAIN i pustą odpowiedzią konektora. [Raport](OMEGA_MIG003_REMOTE_2026-12-01.md). MIG-003 nadal jedynym aktywnym wymaganiem; GATE-09 OPEN.

### 2026-12-01 — MIG-003 archive provenance audit

Two authorized library ZIP archives inspected natively: version 3.0.10, 12172 member metadata records; neither contains either exact pinned 2.6.7 original blob. Fresh remote tree comparison remains 1110/1112, zero drift and extras. v0.2 archive raw materialization unavailable; not verified. No production code change; no new test PASS declared. [Audit](OMEGA_MIG003_ARCHIVE_AUDIT_2026-12-01.md). MIG-003 PARTIAL, subsequent requirements paused, GATE-09 OPEN.

### 2026-12-01 — MIG-004: niezależna poprawka walidacji archiwów

Na polecenie kontynuacji bez ponownego żądania paczki od operatora wykonano niezależny zakres MIG-004 mimo brakujących dwóch zasobów dokumentacyjnych MIG-003, bez zamykania MIG-003 ani zmiany jego kryteriów. Importer odrzuca kolizje plik/katalog, aliasy Unicode i wielkości liter, nieprzenośne nazwy, niespójny typ wpisu i manifesty niejednoznaczne. 15/15 testów celowanych NATIVE (9 nowych, 6 istniejących MIG); walidacja dwóch istniejących ZIP Locally 3.0.10 (12172 wpisy). Brak nowego importu prywatnych danych i pełnej regresji. MIG-004 PARTIAL, MIG-003 PARTIAL, GATE-09 OPEN. [Dowody](OMEGA_MIG004_HARDENING_2026-12-01.md).

### 2026-12-01 — MIG-004: prywatny import z przypiętych obiektów Git

Wspólny silnik odtwarzania danych udostępniono dla katalogu części oraz lokalnej bazy obiektów Git. Nowa ścieżka czyta wyłącznie grupę `archive/chunks/<group>` z jawnego SHA commita, weryfikuje manifest i każdy obiekt, nie kopiuje części na dysk i nie wykonuje sieciowych fetch/push. Domyślny budżet 1 GiB; kontrola ZIP i no-overwrite zachowane. 9 nowych testów i 9 dokładnych regresji (18/18 NATIVE PASS), dodatkowy rzeczywisty proces CLI PASS. Z prywatnego źródła odczytano i zweryfikowano SHA-256 dwóch kompletnych strumieni v6 (15 części, 8 985 424 B); szczegóły prywatnych danych pozostają poza publicznym repo. Nie uruchomiono inferencji, pełnego buildu ani wszystkich archiwów. MIG-003 nadal PARTIAL (dwa oryginalne zasoby), MIG-004 nadal PARTIAL; GATE-09 OPEN. [Dowody](OMEGA_MIG004_GIT_IMPORT_2026-12-01.md).

### 2026-12-01 — MIG-004: bramka strukturalna Safetensors

Importer części lokalnych i Git odrzuca deklarowane pliki Safetensors, których struktura nie odpowiada typom, wymiarom i zakresom tensorów, nawet gdy wszystkie zaufane sumy manifestu i pliku są poprawne. Osobny CLI `models:safetensors-layout` umożliwia kontrolę lokalnego pliku i opcjonalnego zaufanego SHA-256 bez ładowania tensorów. Testy NATIVE 14/14 PASS: 9 walidatora + 5 integracyjnych, w tym rzeczywisty Git i zgodność ścieżek ZIP/opaque. W osobnym odczycie prawdziwego nagłówka adaptera v6 potwierdzono poprawność rozmiarów i pełne pokrycie zakresów dla 288 tensorów. Prywatnych danych nie przeniesiono do publicznego Git. Brak dowodu uruchomienia adaptera, zgodności modelu bazowego, pełnego buildu i pozostałych archiwów. MIG-003 PARTIAL, MIG-004 PARTIAL, GATE-09 OPEN. [Dowody](OMEGA_MIG004_SAFETENSORS_2026-12-01.md).

### 2026-12-02 — MIG-003: offline reconstruction and strict sequence

Powrót do pierwszego otwartego wymagania zgodnie z poleceniem operatora; wcześniejsze częściowe prace MIG-004 pozostają niezamknięte. Ponownie odczytano cztery utrwalone fragmenty Base64, zweryfikowano ich Git SHA-1 i zrekonstruowano dokładne 4 724 490 B PNG w pamięci, identyczne z przypiętym upstream. Pokrycie danych 1112/1112, pokrycie docelowych ścieżek Git 1111/1112. Nowy tryb `restore-recovery` używa istniejącej ścisłej bramki, bez sieci i bez tolerowania braków po odtworzeniu. 25/25 testów celowanych PASS. Nie zmieniono kryterium odbioru ani nie zastąpiono oryginału fixture. Kolejne wymagania wstrzymane do rzeczywistego zamknięcia MIG-003. GATE-09 OPEN. [Dowody](OMEGA_MIG003_OFFLINE_2026-12-02.md).

### 2026-12-02 — MIG-003: native Git transport fallback and library audit

Implemented guarded native Git publication of the exact recovered PNG via temporary index, complete pinned stage comparison and remote main readback. PUB-01..10: 10/10 NATIVE PASS with real local Git remotes and controlled binary fixture; no real GitHub binary publication (HTTP/2 create_blob failure and local DNS). Library metadata and three actual archives checked; no alternate matching asset found. MIG-003 remains PARTIAL, GATE-09 OPEN; no later requirement started. [Evidence](OMEGA_MIG003_NATIVE_PUBLISH_2026-12-02.md).
