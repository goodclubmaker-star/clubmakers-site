# 타임캡슐 보관 정책

- 일반/예약 개봉: 개봉 후 10일, 우표 차감 없음.
- 타임캡슐: 개봉 후 365일, 발송 월 기준 계정당 10건 무료. UTC 월 경계(기존 우표 정책). 1건=1장, 이월/구매/취소 후 복원 없음. 업로드 실패로 예약 행을 삭제하면 자동 복원.
- 예약 개봉(최대 366일)은 별도 무료 기능. 타임캡슐과 함께 선택 가능.
- API POST meta.longTerm=true, GET /api/nangman/postcard with x-nangman-stamp-account returns enabled, monthlyLimit, remaining, resetsAt. 기존 클라이언트는 기본 10일.
- 배포 전 R2 nangman-postcard-long/ 전용 740일 lifecycle 설정 및 다른 규칙과 중복 여부 확인. 검증 후 NANGMAN_LONG_TERM_ENABLED=true 설정. 설정 전에는 장기 보관만 비활성. 기존 저장 경로 및 만료 규칙 유지.
- 계정 UUID 기반 제한이며 로그인 인증은 아님. 별도 IP·저장량 제한도 유지. 기존 IAP 원장은 건드리지 않음.
- Node 22+에서 scripts/nangman-postcard/long-term.test.mjs 및 기존 회귀 테스트 실행.
