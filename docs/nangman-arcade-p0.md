# 낭만오락실 P0 — 오픈소스 도입 검증 (2026-12-14)

## 판정: Open Party Lab 우선 후보 (실행 검증 전)
- 위드팀게임 운영 가이드: https://teamgame.kr/guide — 기능적 참고만. 원본 코드·그래픽·음원 복제 제외.
- Open Party Lab: https://github.com/Hartwich/Open-Party-Lab/tree/94c4d32751bb61507cd78975209ec9e1ec07e5b1 (Apache-2.0). 서버 권위형 Socket.IO, Phaser/DOM 공용 화면, React 휴대폰 컨트롤러, 공유 프로토콜, 게임 플러그인. 각 게임은 인트로/결과 화면도 직접 제공해야 한다. 선택 게임은 별도 저장소.
- Tap Race: https://github.com/Hartwich/tap-race/tree/e6e0a49f9cc7b5baec9fb4d0f4dd1b806c5efb6d (Apache-2.0). 첫 연타 게임 후보.
- Air Jam: https://github.com/vucinatim/air-jam/tree/f4dd579368b9159a342ad8aa5b43d2e56ccb47bc (MIT). SDK 및 서버 0.9.3, Node 22+, 호스트 권위형 상태 동기화, 독립 서버 가능. 게임별 개발 도구로 대안 유지.
- 재배포 시 원본 LICENSE/NOTICE 유지, 변경 표시, 게임별 에셋 라이선스 별도 확인.

## 기존 낭만페이지
clubmakers-site는 Astro 4 정적 빌드, public/nangman에 기존 페이지. 지속 실행되는 Node/Socket.IO는 정적 빌드 또는 일반 Pages 함수로 그대로 호스팅하지 않는다. 별도 HTTPS/WSS 서비스(호스트·컨트롤러 포함)로 운영하고 낭만페이지에서는 링크로 진입하는 구조를 우선 검토. 실제 배포 호스트 미결정. 기존 초대장/참석자 데이터베이스 변경 금지. QR로 닉네임만 입력하는 독립 세션부터 시작.

## 검증
1. 고정 커밋 checkout, lockfile 설치, Open Party Lab verify, test:connections, Tap Race smoke:round.
2. Air Jam lockfile 설치 및 smoke:server (게임 생명주기/라우팅 보안).
3. 두 후보의 테스트 로그와 라이선스 검토 이후 채택 확정. CI 성공은 실기기 성공과 다름.
4. 이후 iOS Safari/Android Chrome, TV 브라우저, 2/8/20명, Wi-Fi/LTE, 화면 잠금/재접속, 점수 중복 방지 검증.

## P1 통과 조건
QR로 참가, 방 생성 권한 분리, 방 코드 추측 방지 및 입력 속도 제한, 참가자가 진행자 명령/점수 변경 불가, 서버 타이머, 동일 라운드 재전송 중복 방지, 연습 점수 제외, 재접속 후 닉네임·점수 유지, 종료 후 같은 방에서 다음 게임으로 전환.
Open Party Lab 기본 호스트 제어 인계 규칙은 행사 관리자 전용 권한에 맞게 별도 강화 필요.
12/23 모임 우선: 연타 경주, 순발력, 퀴즈, 추첨. 센서 게임은 이후 권한·기기별 보정 확인 후 추가.
