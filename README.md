# 찡이 용돈 (PocketRecord)

아내용 아이폰 용돈기입장 PWA. 앱 이름은 "찡이 용돈". 매월 고정 용돈의 잔액을 보여 주고, 월말에 남은 돈을 저축으로 누적한다. 모든 데이터는 기기 안(IndexedDB)에만 저장된다.

- 주소: https://superjoe723.github.io/PocketRecord/ (대소문자 구분). Safari에서 열고 **공유 → 홈 화면에 추가** 후 홈 화면 아이콘으로 실행한다.
- 스펙·결정: `docs/` (설계도 `docs/03_blueprint.md`, 결정 로그 `docs/DECISIONS.md`, 수용 기준 `docs/reviews/MVP.md`)

## 개발
```
npm ci
npm run dev        # http://localhost:5173/PocketRecord/?browser=1  (브라우저 탭 설치 게이트 우회)
npm test           # 단위 테스트 (Vitest)
npm run e2e        # E2E (Playwright Chromium, 먼저 npm run build)
npm run lint && npm run build
```

## 배포
`main`에 병합하면 GitHub Actions(`Deploy Pages`)가 테스트·빌드 후 GitHub Pages에 배포한다.

## 캐릭터 이미지
`src/assets/characters/`에 `home`, `saved`, `empty`, `settings` 이름의 이미지 파일을 넣으면 해당 화면에 표시된다(없으면 이모지). 저장소와 사이트는 공개 상태다.

## 주 1회 기록 알림 (D-021)
1. 저장소 Settings → Secrets and variables → Actions → New repository secret: `VAPID_PRIVATE_KEY` (개인키, 공개 금지)
2. 앱 설정 → 기록 알림 → "주 1회 기록 알림 켜기" → "알림 코드 복사"
3. 받은 코드를 Secret `PUSH_SUBSCRIPTION`으로 등록 (여러 기기면 줄바꿈으로 구분)
4. Actions → "Weekly reminder" → Run workflow 로 바로 시험. 이후 매주 일요일 밤 9시쯤 자동 전송
- 실행이 "expired(410)"로 실패하면 앱에서 알림을 다시 켜고 새 코드를 등록한다. 60일간 커밋이 없어 예약 실행이 꺼지면 Actions 탭에서 다시 켠다.
