# Repository Cleanup Manifest

- **Archived report**: _audit/REPORT.md moved to docs/audits/generator-audit-2025.md prior to deleting _audit/.
- **Deleted files count**: 145
- **Total bytes freed**: 92,367,752 bytes (88.09 MB)

## 1. Kept — Referenced & Preserved Assets

| Path | Bytes | Reason |
| --- | ---: | --- |
| app/favicon.ico | 15,086 | Next.js App Router favicon special file |
| public/logo-dark.png | 232,569 | Referenced in components/ui/SiteLogo.tsx |
| public/logo-light.png | 172,616 | Referenced in SiteLogo.tsx, defaults.ts, PartnerJoinPage, page-context.ts |
| samples.txt | 417,677 | Explicitly preserved source reference for UI primitives |
| docs/audits/generator-audit-2025.md | 65,823 | Moved from _audit/REPORT.md |

## 2. Kept — Needs Human Review (Unreferenced in Source, Under public/)

| Path | Bytes | Reason |
| --- | ---: | --- |
| public/assets/steps/step-account.svg | 722 | Unreferenced in code; kept conservatively under public/ (starter template / earlier step SVG) |
| public/assets/steps/step-climb.svg | 917 | Unreferenced in code; kept conservatively under public/ (starter template / earlier step SVG) |
| public/assets/steps/step-verify.svg | 981 | Unreferenced in code; kept conservatively under public/ (starter template / earlier step SVG) |
| public/assets/steps/step-win.svg | 802 | Unreferenced in code; kept conservatively under public/ (starter template / earlier step SVG) |
| public/file.svg | 391 | Unreferenced in code; kept conservatively under public/ (starter template / earlier step SVG) |
| public/globe.svg | 1,035 | Unreferenced in code; kept conservatively under public/ (starter template / earlier step SVG) |
| public/next.svg | 1,375 | Unreferenced in code; kept conservatively under public/ (starter template / earlier step SVG) |
| public/vercel.svg | 128 | Unreferenced in code; kept conservatively under public/ (starter template / earlier step SVG) |
| public/window.svg | 385 | Unreferenced in code; kept conservatively under public/ (starter template / earlier step SVG) |

## 3. Deleted Files (145 files, 92,367,752 bytes)

| Path | Bytes | Category |
| --- | ---: | --- |
| _audit\analyze_generated.py | 4,657 | Audit scratch script / raw data |
| _audit\analyze_generator_exact.ts | 4,605 | Audit scratch script / raw data |
| _audit\analyze_generator.ts | 6,862 | Audit scratch script / raw data |
| _audit\analyze_references.py | 4,015 | Audit scratch script / raw data |
| _audit\audit_part_a.py | 1,536 | Audit scratch script / raw data |
| _audit\build_samples.ts | 11,013 | Audit scratch script / raw data |
| _audit\data\generated_configs.json | 35,622 | Audit scratch script / raw data |
| _audit\data\generated_fingerprints.csv | 19,307 | Audit scratch script / raw data |
| _audit\data\generated_fingerprints.json | 78,478 | Audit scratch script / raw data |
| _audit\data\ref_static_meta.json | 8,500 | Audit scratch script / raw data |
| _audit\data\reference_fingerprints.csv | 11,546 | Audit scratch script / raw data |
| _audit\data\reference_fingerprints.json | 51,039 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-consumer-1_1440.png | 999,054 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-consumer-1_390.png | 642,785 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-consumer-2_1440.png | 970,387 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-consumer-2_390.png | 782,083 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-consumer-3_1440.png | 974,451 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-consumer-3_390.png | 743,314 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-consumer-4_1440.png | 964,690 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-consumer-4_390.png | 708,998 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-devtools-1_1440.png | 823,280 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-devtools-1_390.png | 628,181 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-devtools-2_1440.png | 897,802 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-devtools-2_390.png | 505,096 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-devtools-3_1440.png | 795,033 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-devtools-3_390.png | 623,633 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-devtools-4_1440.png | 804,627 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-devtools-4_390.png | 644,070 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-local-1_1440.png | 1,795,689 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-local-1_390.png | 852,701 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-local-2_1440.png | 1,000,140 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-local-2_390.png | 807,680 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-local-3_1440.png | 871,990 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-local-3_390.png | 633,143 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-local-4_1440.png | 964,897 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-local-4_390.png | 733,460 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-luxury-1_1440.png | 1,074,572 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-luxury-1_390.png | 680,558 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-luxury-2_1440.png | 1,063,997 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-luxury-2_390.png | 679,590 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-luxury-3_1440.png | 993,562 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-luxury-3_390.png | 815,299 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-luxury-4_1440.png | 959,750 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-luxury-4_390.png | 705,371 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-portfolio-1_1440.png | 927,584 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-portfolio-1_390.png | 748,206 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-portfolio-2_1440.png | 928,653 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-portfolio-2_390.png | 667,958 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-portfolio-3_1440.png | 910,553 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-portfolio-3_390.png | 659,142 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-portfolio-4_1440.png | 918,391 | Audit scratch script / raw data |
| _audit\data\screenshots\generated\audit-portfolio-4_390.png | 695,256 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\aaaaaa_1440.png | 1,650,525 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\aaaaaa_390.png | 885,352 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\aarav-designer-dev_1440.png | 2,662,193 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\aarav-designer-dev_390.png | 862,736 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\aarav-dev-arch_1440.png | 1,547,462 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\aarav-dev-arch_390.png | 867,842 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\bench_1440.png | 963,829 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\bench_390.png | 655,799 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\folio-room_1440.png | 1,018,339 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\folio-room_390.png | 398,273 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\haulbazaar-3d_1440.png | 1,605,808 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\haulbazaar-3d_390.png | 730,867 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\haulbazaar-premium-v2_1440.png | 2,589,840 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\haulbazaar-premium-v2_390.png | 748,374 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\haulbazaar-price_1440.png | 1,585,903 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\haulbazaar-price_390.png | 790,567 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\haulbazaar-price-1_1440.png | 1,562,615 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\haulbazaar-price-1_390.png | 746,355 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\kilnwave_1440.png | 743,749 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\kilnwave_390.png | 366,945 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\mitesh-folio-gsap_1440.png | 2,282,042 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\mitesh-folio-gsap_390.png | 1,394,959 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\mitesh-goyal_1440.png | 2,064,122 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\mitesh-goyal_390.png | 1,295,170 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\mitesh-portfolio-3_1440.png | 1,237,661 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\mitesh-portfolio-3_390.png | 687,889 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\reference_1440.png | 914,984 | Audit scratch script / raw data |
| _audit\data\screenshots\reference\reference_390.png | 478,222 | Audit scratch script / raw data |
| _audit\diff_ref_families.py | 2,770 | Audit scratch script / raw data |
| _audit\exact_family_diffs.py | 1,058 | Audit scratch script / raw data |
| _audit\hydrate_entry.tsx | 451 | Audit scratch script / raw data |
| _audit\inspect_refs_static.py | 3,243 | Audit scratch script / raw data |
| _audit\playwright_audit.mjs | 17,737 | Audit scratch script / raw data |
| _audit\REPORT.md | 66,738 | Moved to docs/audits/generator-audit-2025.md |
| _audit\samples_props.txt | 53,896 | Audit scratch script / raw data |
| _audit\samples\audit_bundle.js | 2,500,981 | Audit scratch script / raw data |
| _audit\samples\audit-consumer-1.html | 188,982 | Audit scratch script / raw data |
| _audit\samples\audit-consumer-2.html | 188,998 | Audit scratch script / raw data |
| _audit\samples\audit-consumer-3.html | 188,797 | Audit scratch script / raw data |
| _audit\samples\audit-consumer-4.html | 188,866 | Audit scratch script / raw data |
| _audit\samples\audit-devtools-1.html | 189,066 | Audit scratch script / raw data |
| _audit\samples\audit-devtools-2.html | 188,998 | Audit scratch script / raw data |
| _audit\samples\audit-devtools-3.html | 189,000 | Audit scratch script / raw data |
| _audit\samples\audit-devtools-4.html | 188,968 | Audit scratch script / raw data |
| _audit\samples\audit-local-1.html | 189,205 | Audit scratch script / raw data |
| _audit\samples\audit-local-2.html | 189,090 | Audit scratch script / raw data |
| _audit\samples\audit-local-3.html | 189,188 | Audit scratch script / raw data |
| _audit\samples\audit-local-4.html | 189,051 | Audit scratch script / raw data |
| _audit\samples\audit-luxury-1.html | 189,011 | Audit scratch script / raw data |
| _audit\samples\audit-luxury-2.html | 189,015 | Audit scratch script / raw data |
| _audit\samples\audit-luxury-3.html | 188,968 | Audit scratch script / raw data |
| _audit\samples\audit-luxury-4.html | 189,029 | Audit scratch script / raw data |
| _audit\samples\audit-portfolio-1.html | 188,995 | Audit scratch script / raw data |
| _audit\samples\audit-portfolio-2.html | 188,953 | Audit scratch script / raw data |
| _audit\samples\audit-portfolio-3.html | 188,901 | Audit scratch script / raw data |
| _audit\samples\audit-portfolio-4.html | 188,911 | Audit scratch script / raw data |
| _audit\seed_samples.ts | 6,328 | Audit scratch script / raw data |
| _audit\shims\next-dynamic.tsx | 1,060 | Audit scratch script / raw data |
| _audit\shims\next-link.tsx | 234 | Audit scratch script / raw data |
| docs\screenshots\phase-2\library-1440-dark.png | 1,889,388 | Audit scratch script / raw data |
| docs\screenshots\phase-2\library-1440-light.png | 1,932,142 | Audit scratch script / raw data |
| docs\screenshots\phase-2\library-375-dark.png | 1,578,927 | Audit scratch script / raw data |
| docs\screenshots\phase-2\library-375-light.png | 1,583,508 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-bold-campus-1440-dark.png | 237,283 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-bold-campus-1440-light.png | 851,954 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-bold-campus-375-dark.png | 91,405 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-bold-campus-375-light.png | 93,573 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-cinema-stage-1440-dark.png | 288,152 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-cinema-stage-1440-light.png | 999,446 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-cinema-stage-375-dark.png | 89,167 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-cinema-stage-375-light.png | 92,417 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-color-black-1440-light.png | 937,159 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-color-yellow-1440-light.png | 1,222,773 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-editorial-journal-1440-dark.png | 774,001 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-editorial-journal-1440-light.png | 1,187,917 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-editorial-journal-375-dark.png | 330,579 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-editorial-journal-375-light.png | 252,422 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-interactive-lab-1440-dark.png | 131,621 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-interactive-lab-1440-light.png | 604,141 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-interactive-lab-375-dark.png | 65,053 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-interactive-lab-375-light.png | 66,791 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-studio-minimal-1440-dark.png | 217,527 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-studio-minimal-1440-light.png | 686,415 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-studio-minimal-375-dark.png | 122,031 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-studio-minimal-375-light.png | 119,637 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-terminal-blueprint-1440-dark.png | 169,726 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-terminal-blueprint-1440-light.png | 551,676 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-terminal-blueprint-375-dark.png | 85,151 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-terminal-blueprint-375-light.png | 79,324 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-warm-atelier-1440-dark.png | 264,019 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-warm-atelier-1440-light.png | 1,027,999 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-warm-atelier-375-dark.png | 70,567 | Audit scratch script / raw data |
| docs\screenshots\phase-5\qa-warm-atelier-375-light.png | 68,145 | Audit scratch script / raw data |
