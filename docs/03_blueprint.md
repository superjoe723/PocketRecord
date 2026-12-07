# 03. 설계도

상태: **v2 (기술 설계 반영) — 6단계 착수 점검에서 확인 후 개발 기준 확정**. v1 승인·Q1~Q10 확정 (2026-12-07)

## 개정 이력
| 버전 | 날짜 | 내용 |
|---|---|---|
| v1 | 2026-12-07 | 최초 작성 |
| v1 승인 | 2026-12-07 | 확인 요청 Q1~Q10 기본값 전부 승인 |
| v2.1 | 2026-12-07 | 구현 세부 반영(D-017), 프로브·`/dev/` 배포 제거(D-016) |
| v2 | 2026-12-07 | 4단계 기술 결정 반영: P2·P3 MVP 승격(FN-11, FN-12), 기술 스택·구조·스키마·배포 추가(11~16장), v2 신규 기본값(V1~V8) |

## 1. 개요
- **정의**: 아내용 아이폰 용돈기입장. 매월 고정 용돈 잔액 중심, 월말 남은 돈은 저축으로 누적.
- **우선순위**: P0 = MVP 전체. F1~F9 + 되돌리기(FN-10) + 백업 일시 표시(FN-11) + 설치 안내(FN-12). 이후 후보: 캐릭터 반응(P4).

| 범위 | 포함 | 제외 |
|---|---|---|
| 기능 | 입력, 잔액 홈, 내역, 카테고리, 통계, 월 마감, 용돈 설정, 백업, 테마, 되돌리기 | 위젯, 알림, 계정, 동기화, 앱 잠금, 예산, 즐겨찾기, 다크 모드 |

## 2. 기능 명세
| ID | 기능 | 설명 | 입력 → 출력 | 예외·규칙 |
|---|---|---|---|---|
| FN-01 | 빠른 입력 | 숫자패드로 금액 → 카테고리 탭 → 저장 | 금액(정수, 원), 지출/수입, 카테고리, 날짜(기본 오늘), 메모(선택) → 내역 1건 저장, 잔액 갱신 | 금액 0 불가. 최대 자릿수 제한. 날짜 변경은 선택 시에만 |
| FN-02 | 잔액 홈 | 이번 달 남은 용돈을 크게 표시, 이번 달 수입·지출 합, 누적 저축, 최근 내역 5건 | 저장 데이터 → 화면 | 잔액이 음수면 "초과" 표시 |
| FN-03 | 내역 관리 | 월별 목록(날짜별 그룹), 월 이동, 수정·삭제 | 내역 선택 → 수정/삭제 | 마감된 월 내역도 수정 가능, 마감값 재계산 (Q4) |
| FN-04 | 카테고리 관리 | 지출·수입 카테고리 추가·이름/아이콘 수정·삭제·순서 변경 | | 사용 중 카테고리 삭제 시 내역은 보존(보관 처리, 목록에서만 숨김) |
| FN-05 | 월별 통계 | 선택 월의 카테고리별 지출 비율(원형/막대)과 최근 6개월 지출 추이 | 월 선택 → 차트 | 데이터 없으면 빈 상태 화면 |
| FN-06 | 월 마감·저축 | 새 달이 되면 지난달 정산: 저축 += (그달 용돈 + 수입 − 지출). 음수면 차감 | 앱 실행 시 자동 | 앱을 안 연 사이 여러 달이 지났으면 순서대로 모두 마감 (Q2) |
| FN-07 | 월 용돈 설정 | 월 고정 용돈 금액 설정·변경 | 금액 → 설정 저장 | 적용 시점 (Q3) |
| FN-08 | 백업 | 전체 데이터를 파일로 내보내기, 파일에서 가져오기 | 설정 → 파일 | 가져오기는 현재 데이터를 **덮어씀** → 확인 경고. 형식 검증 실패 시 거부 |
| FN-09 | 캐릭터 테마 | 파스텔 톤 + 우사기 이미지 슬롯(홈, 빈 상태, 저장 완료, 설정 등) | | 이미지는 개발자 제공, 없으면 임시 이모지·일러스트 (Q8) |
| FN-10 | 되돌리기 | 삭제·수정 직후 5초간 "되돌리기" 노출 | | 시간 경과 또는 화면 이동 시 소멸 |
| FN-11 | 백업 일시 표시 (P2) | 설정·홈에 "마지막 백업: n일 전" 표시, 백업한 적 없거나 30일 이상이면 경고 문구 | 내보내기 성공 시 시각 저장 | 내보내기 취소·실패는 시각 갱신 안 함 |
| FN-12 | 설치 안내 (P3) | 홈 화면에 설치되지 않은 상태(브라우저 탭)로 열면 입력을 막고 "공유 → 홈 화면에 추가" 단계별 안내를 표시 | 실행 모드 감지 → 안내 화면 | 개발·테스트용 우회 있음 (V6) |

## 3. 인터페이스

### 화면 목록
| 화면 | 구성 |
|---|---|
| 홈 | 남은 용돈(대형), 수입/지출 합, 누적 저축, 최근 내역, 우사기 이미지, **+ 입력 버튼** |
| 입력 (시트) | 지출/수입 토글, 금액 표시, 숫자패드, 카테고리 칩, 날짜·메모 접이식, 저장 |
| 내역 | 월 선택, 날짜별 그룹 목록, 항목 탭 → 수정/삭제 |
| 통계 | 월 선택, 카테고리 비율 차트, 6개월 추이 |
| 설정 | 월 용돈, 카테고리 관리, 백업(내보내기/가져오기), 앱 정보 |

### 이동 흐름
```mermaid
flowchart LR
  Home[홈] -->|+ 버튼| Input[입력 시트]
  Input -->|저장| Home
  Home --- Tabs{{하단 탭}}
  Tabs --> History[내역]
  Tabs --> Stats[통계]
  Tabs --> Settings[설정]
  History -->|항목 탭| Edit[수정/삭제]
  Settings --> Allowance[월 용돈]
  Settings --> Cats[카테고리 관리]
  Settings --> Backup[백업]
```

### 디자인 원칙
- 파스텔(크림·노랑·연핑크), 둥근 모서리, 큰 글씨, 한 손 조작(입력 버튼·숫자패드는 화면 하단).
- 우사기 이미지는 화면별 슬롯으로 관리해 교체 가능.
- 아이폰 세로 화면 전용, 안전 영역 고려.

## 4. 사용자 흐름
- **첫 사용**: 앱 실행 → 월 용돈 금액 입력 → (월 시작일은 1일 고정, Q1) → 홈.
- **일상**: 홈 → + → 금액 → 카테고리 탭 → 저장(홈으로 복귀, 잔액 갱신).
- **월 전환**: 앱 실행 시 FN-06 자동 실행, 지난달 요약을 홈에서 한 번 보여줌(저축 변화).
- **기기 교체**: 구 폰 백업 내보내기 → 새 폰 가져오기.

## 5. 데이터 모델 (개념)
| 엔티티 | 필드 | 비고 |
|---|---|---|
| Settings | 월 용돈 금액, 월 시작일, 최초 사용 월 | 용돈 변경 이력은 월별 스냅샷(MonthClosing.allowance)에 남김 |
| Category | id, 종류(지출/수입), 이름, 아이콘, 순서, 보관 여부 | |
| Transaction | id, 종류, 금액(정수 원), categoryId, 날짜, 메모, 생성·수정 시각 | |
| MonthClosing | 월 키(YYYY-MM), 그달 용돈, 수입 합, 지출 합, 남은 금액, 마감 시각 | 내역 수정 시 재계산 |
| (파생) 누적 저축 | Σ MonthClosing.남은 금액 | 저장하지 않고 계산 |
| (파생) 현재 잔액 | 이번 달 용돈 + 이번 달 수입 − 이번 달 지출 | |

금액은 원화 정수. 시간은 한국 시간대 기준 날짜 처리.

## 6. 시스템 구성 개념도
```mermaid
flowchart LR
  UI[화면] --> Logic[앱 로직: 잔액·마감·통계 계산]
  Logic --> Store[(기기 내 저장소)]
  Logic <--> File[백업 파일]
```
서버·외부 전송 없음.

## 7. 권한·개인정보·보안
- 모든 데이터는 아내 기기 안에만 저장. 서버·분석·광고 없음.
- 백업 파일은 평문(암호화 없음). 보관은 사용자 책임 → 설정 화면에 한 줄 안내.
- 앱 잠금 없음(기각). 기기 잠금에 의존.

## 8. 비기능 요구
- 오프라인 완전 동작 (권장).
- 입력 완료까지 5초 이내 목표 (권장).
- iOS 26 이상 Safari/홈 화면 기준 확인.
- 한국어 UI, 원화 고정.
- 데이터 손상 방지: 저장은 항목 단위 트랜잭션, 백업 가져오기 전 검증.

## 9. 확인 요청 사항 (Claude 기본값, 한 번에 승인)
| # | 질문 | Claude 기본값 | 근거 |
|---|---|---|---|
| Q1 | 월 시작일 | **매월 1일** (설정 불가) | 단순함. 지급일이 다르면 변경 |
| Q2 | 앱을 안 연 사이 여러 달 경과 | 중간 달도 용돈만큼 저축으로 마감 (지출 없으면 용돈 전액) | 월 용돈은 지급된 것으로 간주 |
| Q3 | 월 용돈 변경 적용 시점 | **변경 시 "이번 달부터 / 다음 달부터" 선택**, 기본은 다음 달부터 | 이미 쓴 달의 정산이 바뀌는 것 방지 |
| Q4 | 마감된 달 내역 수정 | 허용, 해당 월 마감값과 누적 저축 자동 재계산 | 오타 수정 필요 |
| Q5 | 저축이 마이너스가 될 때 | 허용, 홈에 "저축 −n원" 표시 | 초과 지출 현실 반영 |
| Q6 | 기본 지출 카테고리 | 식비 / 카페·간식 / 쇼핑 / 교통 / 문화·취미 / 미용 / 선물·경조사 / 기타 | 용돈 사용 일반 패턴 |
| Q7 | 기본 수입 카테고리 | 선물 / 환급 / 기타 수입 | |
| Q8 | 캐릭터 이미지 슬롯 | 홈 1, 입력 저장 완료 1, 빈 상태 1, 설정 1. 이미지 없으면 임시 이모지 | 이미지 수 최소화 |
| Q9 | 되돌리기 유지 시간 | 5초 | 일반적 스낵바 시간 |
| Q10 | 통화·언어 | 원화, 한국어만 | |

## 10. 미결 사항
| 항목 | 결정 단계 |
|---|---|
| ~~앱 형태(PWA 등), 호스팅, 설치 방법~~ | ✅ 해결 — 4단계 D0-1~2 (04 문서) |
| ~~저장소 종류~~ | ✅ 해결 — IndexedDB(Dexie), D0-7 |
| 저장소 영속성 실기기 검증 | M0 프로브 (6단계 이후 첫 작업) |
| ~~P3(설치 안내)·P2(백업 일시) 재확인~~ | ✅ 해결 — 둘 다 MVP 승격 (D0-4, D0-5) |
| 캐릭터 이미지 제공 방식·시점 | 6단계 (방식은 "빌드에 포함" 확정, 파일 제공 시점만 남음) |

---

# v2 — 기술 설계

## 11. 기술 스택 요약
| 영역 | 선택 |
|---|---|
| 앱 형태 | PWA (홈 화면에 추가), iOS 26 이상 Safari |
| 언어·UI | TypeScript, React 19, Vite |
| 로컬 저장 | IndexedDB via Dexie 4 (+ `dexie-react-hooks`로 화면 실시간 갱신), `navigator.storage.persist()` 요청 |
| PWA | vite-plugin-pwa (서비스 워커 precache, 매니페스트) |
| 차트 | 직접 만든 SVG (도넛, 막대) |
| 테스트 | Vitest(단위), Playwright(Chromium, iPhone 크기·터치 에뮬레이션), 실기기 |
| 호스팅·배포 | GitHub Pages, GitHub Actions |
| 백엔드·운영 도구 | 없음 |

버전은 착수 시점(6단계 A항목)에 최신으로 확정한다. 4단계 조회값: vite 8.4.1, react 19.3.1, dexie 4.4.7, vite-plugin-pwa 2.0.0. vite-plugin-pwa는 메이저 버전이 올라간 상태라 **설정 방식을 착수 시 문서로 재확인**한다.

## 12. 4단계 결정으로 바뀐 점
| 항목 | v1 | v2 | 사유 |
|---|---|---|---|
| 앱 형태 | 기술 중립 | PWA | D0-1 |
| 저장 | "기기 내 저장소" | IndexedDB(Dexie) + persist() | D0-7 |
| 기능 | F1~F9 + 되돌리기 | + FN-11 백업 일시 표시, FN-12 설치 안내 (MVP) | D0-4, D0-5 |
| 캐릭터 이미지 | 방식 미정 | 빌드에 포함, 교체·제거 가능한 슬롯 | D0-6 |
| 백업 | 전체 데이터 파일 | 파일 공유 시트(`navigator.share` files) 우선, 실패 시 대체 경로. 이미지는 빌드 포함이라 백업 대상 아님 | 설치형 PWA 제약 (R2) |
| 배포 | 미정 | GitHub Pages 하위 경로(`/PocketRecord/`), 저장소 public 전환 필요 | D0-2 |
| 중간 결과물 전달 | 미정 | 브랜치별 미리보기 없음 → `/dev/` 하위 경로 동시 배포 시도(M0에서 시험) | GitHub Pages 단일 사이트 |
기능 삭제·연기: **없음** (기능은 추가만 됨).

## 13. 저장소·모듈 구조
```
PocketRecord/
├── index.html
├── package.json / tsconfig.json / vite.config.ts
├── public/                      # 앱 아이콘(192·512·apple-touch), 정적 파일
├── src/
│   ├── main.tsx                 # 진입점, 서비스 워커 등록, persist() 요청
│   ├── app/                     # App, 탭 전환, 실행 모드 게이트(FN-12)
│   ├── ui/
│   │   ├── screens/             # Home, InputSheet, History, Stats, Settings, CategoryManager, AllowanceEditor, BackupPanel, InstallGuide
│   │   └── components/          # Numpad, CategoryChips, Snackbar(undo), DonutChart, BarChart, CharacterSlot
│   ├── domain/                  # 순수 함수, 외부 의존 없음
│   │   ├── types.ts  money.ts  month.ts(KST)  balance.ts  closing.ts  stats.ts  backup.ts(직렬화·검증)
│   ├── data/                    # Dexie 접근
│   │   ├── db.ts  repositories/(transactions, categories, allowances, meta)  seed.ts  closingService.ts
│   └── assets/characters/       # 우사기 이미지 파일, slots.ts(슬롯 이름 → 파일 매핑)
├── tests/                       # Vitest (domain 중심)
├── e2e/                         # Playwright
├── .github/workflows/           # ci.yml(테스트), deploy.yml(Pages 배포)
└── docs/
```
**의존 방향**: `ui → data → domain`, `ui → domain`. `domain`은 어느 쪽도 import하지 않는다. 월 마감 실행(`closingService`)은 data 계층에 두고 계산은 domain 함수에 위임한다.

## 14. 데이터 스키마와 규칙

### Dexie 테이블 (DB 이름은 배포 경로별로 분리: 운영 `pocketrecord`, `/dev/` 빌드 `pocketrecord-dev` — 같은 origin(`superjoe723.github.io`)을 공유하므로 충돌 방지)
| 테이블 | 키·인덱스 | 필드 |
|---|---|---|
| transactions | `id`(자동), `date`, `[date+id]`, `categoryId` | id, kind(`expense`\|`income`), amount(정수 원, >0), categoryId, date(`YYYY-MM-DD`, KST), memo, createdAt, updatedAt |
| categories | `id`(자동), `kind` | id, kind, name, icon(이모지 또는 슬롯 키), order, archived(boolean) |
| allowances | `effectiveFrom`(월 키 `YYYY-MM`) | effectiveFrom, amount |
| closings | `monthKey` | monthKey, allowance, income, expense, remainder, closedAt |
| meta | `key` | firstMonth, lastClosedMonth, lastBackupAt, schemaVersion |

### 도메인 함수 명세 (모두 순수 함수, 단위 테스트 대상)
| 함수 | 입력 → 출력 | 규칙 |
|---|---|---|
| `monthKeyOf(date)` / `todayKst()` | 날짜 → `YYYY-MM` / 한국 시간 오늘 | Asia/Seoul 기준, 기기 시간대와 무관 |
| `allowanceFor(month, allowances)` | 해당 월 이전(포함) 중 가장 최근 effectiveFrom의 금액 | 없으면 오류(첫 사용 시 항상 생성) |
| `monthTotals(month, txs)` | 수입 합, 지출 합 | |
| `balance(month, allowances, txs)` | 용돈 + 수입 − 지출 | 음수 허용(초과 표시) |
| `closeMonth(month, allowances, txs)` | MonthClosing | remainder = balance |
| `monthsToClose(lastClosed, today)` | 마감해야 할 월 목록 | `lastClosed` 다음 달 ~ 오늘 달 **직전**까지, 오늘 달은 제외 |
| `savingsTotal(closings)` | Σ remainder | 음수 허용 (Q5) |
| `categoryShares(month, txs, cats)` | 카테고리별 지출 합·비율 | 보관 처리된 카테고리도 내역 있으면 포함 |
| `monthlyTrend(endMonth, n, txs)` | 최근 n개월 지출 합 | 데이터 없는 달은 0 |
| `serializeBackup(state)` / `parseBackup(json)` | 백업 JSON ↔ 상태 | 검증 실패 시 오류 목록 반환, 부분 적용 없음 |

### 월 마감 흐름 (FN-06)
1. 앱 실행 시 `closingService.run()`: `monthsToClose(meta.lastClosedMonth, todayKst())` 순서대로 `closeMonth` 결과를 closings에 저장하고 `lastClosedMonth` 갱신 (한 Dexie 트랜잭션).
2. 최초 사용: 용돈 설정 시 `firstMonth = 이번 달`, `lastClosedMonth = 직전 달`, allowances에 `{effectiveFrom: 이번 달}` 저장.
3. 마감된 달의 내역 수정·삭제·추가 시 해당 월 closing을 즉시 재계산 (Q4). 마감 후 설정한 용돈 변경은 `effectiveFrom` 이후 달에만 영향.
4. 월 용돈 변경(FN-07): "이번 달부터/다음 달부터" 선택(기본 다음 달) → `effectiveFrom` 항목 추가 또는 덮어쓰기. **이미 마감된 달에는 적용하지 않음** (이번 달 이전 선택 불가).
5. 홈에서 월 전환 직후 한 번 지난달 요약 표시: 마지막으로 본 월을 `meta`(또는 `localStorage`)에 기록.

### 백업 파일 형식 (JSON, 파일명 `pocketrecord-backup-YYYYMMDD.json`)
```
{ "app": "pocketrecord", "format": 1, "exportedAt": "ISO8601",
  "meta": { "firstMonth": "...", "lastClosedMonth": "..." },
  "allowances": [...], "categories": [...], "transactions": [...] }
```
closings는 저장하지 않고 가져오기 후 재계산한다. 가져오기: `parseBackup` 검증 → 확인 대화상자(현재 데이터 덮어씀) → 한 트랜잭션으로 전체 교체 → 재계산. 내보내기 성공 시 `lastBackupAt` 갱신.

## 15. 구현 단위와 상태

| 화면 | 구현 단위 | 상태 정의 |
|---|---|---|
| 앱 게이트 | `app/Gate` | `standalone` 아님 → InstallGuide, 최초 사용 → 용돈 설정 마법사, 그 외 탭 화면 |
| 홈 | `Home` | 로딩 / 정상 / 초과(잔액<0 강조) / 마감 요약 표시 |
| 입력 | `InputSheet`, `Numpad`, `CategoryChips` | 금액 0 → 저장 불가, 저장 중, 저장 후 시트 닫기 + 잔액 갱신, 최대 금액 초과 입력 무시 |
| 내역 | `History` | 월 선택, 빈 상태(캐릭터 슬롯), 수정·삭제 → Snackbar 되돌리기 5초 |
| 통계 | `Stats`, `DonutChart`, `BarChart` | 빈 상태 / 정상 |
| 설정 | `Settings`, `AllowanceEditor`, `CategoryManager`, `BackupPanel` | 백업 일시·경고(FN-11), 가져오기 확인, 오류 표시 |
| 설치 안내 | `InstallGuide` | 단계별 이미지·문구(공유 → 홈 화면에 추가), 개발용 우회 시 숨김 |

**캐릭터 슬롯**: `slots.ts`가 `home | saved | empty | settings` 4개 슬롯을 파일 경로에 매핑. 파일이 없으면 이모지 대체. 이미지 교체·제거는 이 파일과 `assets/characters/`만 수정하면 된다.

**PWA 구성**: `display: standalone`, 아이콘 192/512 + apple-touch-icon, `start_url`·`scope`는 배포 경로(`/PocketRecord/`)로 설정, 서비스 워커로 앱 파일 precache(오프라인 동작), 업데이트는 새 버전 감지 시 다음 실행에 적용.

## 16. 배포 (D0-2)
- `deploy.yml`: `main` 푸시 → 테스트·빌드(`base=/PocketRecord/`) → Pages 아티팩트 업로드 → 배포 (GitHub Pages "GitHub Actions" 소스 사용, 비밀 값 불필요).
- `/dev/` 동시 배포(옵션): `dev` 브랜치도 `base=/PocketRecord/dev/`로 빌드해 같은 아티팩트의 `dev/` 폴더에 포함. 운영·dev가 같은 origin이라 DB 이름과 서비스 워커 scope를 분리해야 하며 **M0에서 실제 동작을 시험**한다. 안 되면 마일스톤 전달은 main 배포로 대체.
- 저장소 public 전환은 개발자가 6단계 착수 직전에 직접 수행. 공개 URL 대소문자(`PocketRecord`)는 Pages 설정 후 확인.
- CI(`ci.yml`): PR·푸시마다 Vitest 실행 (Playwright E2E는 마일스톤 시점에 수동 실행).

## 17. v2 신규 기본값 (✅ 2026-12-07 확정, D-011)
| # | 질문 | Claude 기본값 | 근거 |
|---|---|---|---|
| V1 | 내역 날짜 범위 | 최초 사용 월 1일 ~ 오늘 (미래 불가) | 마감 로직 단순화 |
| V2 | 금액 최대 | 9,999,999원 (7자리) | 용돈 규모, 입력 실수 방지 |
| V3 | 카테고리 삭제 | 내역이 있으면 보관 처리(숨김), 없으면 완전 삭제 | 통계 정합성 |
| V4 | 저장 후 | 시트 닫고 홈 복귀 (연속 입력 모드 없음) | 정의서 흐름 |
| V5 | 백업 경고 임계 | 마지막 백업 30일 경과 또는 없음 | 데이터 손실 대비 |
| V6 | 설치 안내 게이트 | 브라우저 탭에서는 입력 차단·안내만 표시. 개발용 우회는 빌드 플래그/`?browser=1`로만 (운영 빌드에서도 URL로 우회 가능하되 안내 없음) | 홈 화면 앱과 Safari 탭은 저장소가 분리되는 것으로 알려져 있어 탭에 입력하면 데이터가 갈라짐 (M0에서 확인) |
| V7 | 설정 저장 방식 | 월 용돈·마지막 본 월 등은 IndexedDB meta/allowances에 저장 | 단일 저장소로 백업 일원화 |
| V8 | 앱 이름·아이콘 | 이름 "PocketRecord", 아이콘은 임시(이모지 기반 단색)로 두고 이미지 제공 후 교체 | 식별자는 6단계 확정 |
