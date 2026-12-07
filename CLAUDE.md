# PocketRecord (아이폰용 용돈기입장)

아내가 사용할 아이폰용 용돈기입장 앱. 코드 작성 전에 스펙을 문서로 확정하는 프레임워크(app-spec-framework)로 진행한다.

## 규칙
- 계획 문서: `docs/DEVELOPMENT_PLAN.md` (진행 현황 표 포함)
- 승인 게이트: 각 단계는 개발자 승인 후 종료. 6단계 완료 + "개발 시작" 확인 전에는 제품 코드를 쓰지 않는다.
- 결정권은 개발자에게. 선택지 비교 + 하나를 근거와 함께 추천.
- 모든 결정은 `docs/DECISIONS.md`에 기록. 앞 단계 수정 시 지우지 않고 새 항목 추가.
- 비밀 값(키·토큰) 커밋 금지.
- 언어: 문서·대화는 한국어, 코드·식별자·커밋 제목은 영어.

## 현재 단계
**MVP v1.0.0 배포 완료 (2026-12-07, PR #2)** (D-016, 수용 기준 `docs/reviews/MVP.md`). 설계도 v2.1이 기준. 이후 변경은 개발자 확인 후 설계도·결정 로그 갱신.

## 개발 규칙 (D-012)
- 브랜치: `main`(운영, 병합은 개발자 승인 후) / 작업 브랜치. 이 세션의 작업 브랜치에서만 push한다. (`dev`는 D-016으로 사용 안 함)
- 커밋: Conventional Commits, 영어 제목. 코드 스타일: Prettier + ESLint + TypeScript strict.
- 마일스톤마다 `docs/reviews/M{n}.md`에 리뷰 기록. 태그 v0.1.0 … v1.0.0.
- 앱 이름 "찡이 용돈"(D-020, 이전 "용돈기입장"), URL 경로 `/PocketRecord/`, DB 이름 `pocketrecord`.

## 명령
- `npm test` / `npm run test:tz` / `npm run e2e`(빌드 후) / `npm run lint` / `npm run build`
- 로컬 확인은 `?browser=1`로 설치 게이트 우회
