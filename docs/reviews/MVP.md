# MVP 수용 기준표 (D-016 일괄 구현)

상태: ✅ 자동 테스트 통과 (2026-12-07) · 실기기 미검증 (D-016)

검증 명령: `npm test`(단위 38개), `npm run test:tz`(LA·키리티마티 시간대), `npm run e2e`(Playwright Chromium, iPhone 크기, 3개), `npm run lint`, `npm run build`.

| 스펙 | 내용 | 검증 위치 | 결과 |
|---|---|---|---|
| FN-01 | 숫자패드 → 카테고리 → 저장, 날짜 기본 오늘, 메모, 지출/수입 | e2e full flow | ✅ |
| FN-02 | 홈: 남은 용돈, 용돈·수입·지출, 누적 저축, 최근 5건 | e2e | ✅ |
| FN-03 | 월별 내역, 날짜 그룹, 월 이동, 수정·삭제 | e2e | ✅ |
| FN-04 | 카테고리 추가·수정·삭제·순서 | `repo.test` categories, e2e | ✅ |
| FN-05 | 카테고리 비율 도넛, 6개월 막대 | `stats.test`, e2e | ✅ |
| FN-06 | 월 전환 자동 마감(시작·포그라운드 복귀·날짜 변경 시) | `repo.test` closing, e2e(앱을 켠 채 월 변경) | ✅ |
| FN-07 | 월 용돈 설정·변경 | `repo.test` allowance, e2e | ✅ |
| FN-08 | 백업 내보내기(공유 → 다운로드 → 텍스트 복사)·가져오기(덮어쓰기 확인, 검증) | `backup.test`, `repo.test` backup, e2e(다운로드·가져오기·잘못된 내용 거부) | ✅ (iOS 공유 시트는 미검증) |
| FN-09 | 캐릭터 슬롯 4곳, 파일 없으면 이모지 | 스크린샷 확인 | ✅ |
| FN-10 | 수정·삭제 후 5초 되돌리기, 화면 이동 시 소멸 | `repo.test` restore, e2e | ✅ |
| FN-11 | 마지막 백업 일시, 30일 경과·없음 경고 | e2e(34일 전 ⚠️) | ✅ |
| FN-12 | 브라우저 탭은 설치 안내만, `?browser=1` 우회 | e2e install gate | ✅ |
| Q1 | 월 시작일 1일 | `month.test` | ✅ |
| Q2 | 안 연 사이 여러 달 → 용돈만큼 저축 마감 | `closing.test`, `repo.test`, e2e | ✅ |
| Q3 | 이번 달/다음 달 선택, 기본 다음 달 | `repo.test`, e2e | ✅ |
| Q4 | 마감된 달 수정 시 재계산 (되돌리기 포함) | `repo.test`, e2e | ✅ |
| Q5 | 마이너스 저축 허용·표시 | `closing.test`, e2e("저축 −72,000원") | ✅ |
| Q6·Q7 | 기본 카테고리 | `repo.test` first use | ✅ |
| Q8 | 캐릭터 슬롯 home/saved/empty/settings | 코드·스크린샷 | ✅ |
| Q9 | 되돌리기 5초 | 코드(`UNDO_MS`) | ✅ |
| Q10 | 원화·한국어 | 전 화면 | ✅ |
| V1 | 날짜: 최초 사용 월 1일 ~ 오늘 | `repo.test`, e2e(min/max) | ✅ |
| V2 | 최대 9,999,999원 | `money.test`, `repo.test`, e2e | ✅ |
| V3 | 내역 있는 카테고리는 숨김 | `repo.test`, e2e | ✅ |
| V4 | 저장 후 홈 복귀 | e2e | ✅ |
| V5 | 백업 경고 30일 | e2e | ✅ |
| V6 | 탭 입력 차단 | e2e | ✅ |
| V7 | IndexedDB 단일 저장소 | 구조 | ✅ |
| V8 | 이름 "용돈기입장", 임시 아이콘 | manifest | ✅ |
| 비기능 | 오프라인 동작 | e2e offline | ✅ (Chromium) |
| 비기능 | KST 기준 날짜 | `month.test`, `test:tz` | ✅ |

## 실기기 미검증 항목 (D-016으로 생략)
- iOS 홈 화면 PWA의 저장소 장기 유지(R1), 설치형 앱의 공유 시트 파일 저장(R2), 탭/설치 앱 저장소 분리 방식.
- 대응: 백업 3단계 대체 경로(공유 → 다운로드 → 텍스트 복사·붙여넣기 가져오기), 30일 백업 경고, `persist()` 요청.

## 알려진 사항
- `npm audit` 보통 등급: `vite-plugin-pwa → workbox-build → glob/minimatch`. 빌드 도구에만 쓰이고 배포되는 앱 코드에는 포함되지 않음.
- 우사기 이미지 적용(2026-12-07, D-018): `src/assets/characters/`의 `home`·`saved`·`empty`·`settings`·`welcome`. 바꾸려면 같은 이름으로 파일 교체.

## 배포 확인 (Claude, 2026-12-07)
| 항목 | 결과 |
|---|---|
| PR #2 병합, "Deploy Pages" | ✅ success |
| `/PocketRecord/` | ✅ 200, 제목 용돈기입장, 브라우저 탭에서 설치 안내·배너 이미지 표시 |
| `?browser=1` | ✅ 첫 사용 화면, 콘솔 오류 없음 |
| `manifest.webmanifest`, `sw.js`, 아이콘 | ✅ 200, scope `/PocketRecord/` |
| 서비스 워커 | ✅ 활성화 후 제어, 사전 캐시 14개(이미지 5개 포함), 오프라인 재방문 동작 (Chromium) |
| `/PocketRecord/probe/` | ✅ 404 (제거됨) |
