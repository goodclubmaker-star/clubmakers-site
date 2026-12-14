# 낭만오락실 P1-B1 — 관리자 보호

P0 CI #49206523136 성공: Open Party Lab 게임 시나리오 22/22, 연결 테스트 17개 통과·4개 미실행, Air Jam 통과. 메인 후보를 Open Party Lab으로 선정한다.

기존 Astro 사이트와 분리된 Node 22 / Socket.IO 서버, TV와 컨트롤러 정적 빌드를 한 컨테이너에서 제공한다. Tap Race, Light Trails 고정 커밋 포함. 원본 소스와 라이선스/NOTICE를 이미지에 유지한다. 아직 공개 배포하지 않는다. 게임 에셋의 개별 권리 검토가 끝나기 전에는 이미지 외부 배포 금지.

## 개발 PC 테스트 (Docker 필요)
저장소 루트에서: 관리자 비밀번호는 32자 이상의 무작위 문자열을 로컬 환경변수 NANGMAN_ADMIN_SECRET에 설정 (소스에 저장 금지).
```sh
docker build -t nangman-arcade:dev arcade
docker run --rm -e NANGMAN_ADMIN_SECRET -p 127.0.0.1:3000:3000 -e PUBLIC_CONTROLLER_ORIGIN=http://127.0.0.1:3000/controller nangman-arcade:dev
```
PC 브라우저 http://127.0.0.1:3000/nangman-admin 에서 로그인 후 방 생성. 동일 PC의 브라우저 탭으로 참가 가능.
신뢰하는 사설 Wi-Fi에서 실제 휴대폰 시험 시 PC의 LAN IPv4를 예컨대 192.168.1.20 대신 실제 값으로 넣는다. 
```sh
docker run --rm -e NANGMAN_ADMIN_SECRET -p 192.168.1.20:3000:3000 -e PUBLIC_CONTROLLER_ORIGIN=http://192.168.1.20:3000/controller nangman-arcade:dev
```
PC와 휴대폰이 같은 Wi-Fi에 있고 방화벽 및 AP 격리가 허용해야 한다. TV는 PC HDMI 연결로 사용 가능. 터치 위주 게임만 검증한다. HTTP LAN에서는 일부 센서와 마이크 권한이 제한된다. 공용 인터넷 포트 포워딩 금지.

## 남은 배포 게이트
- P1-A CI #49208532992 통과: 실제 호스팅 번들, 자산 MIME, QR URL, 실시간 경기.
- P1-B1: 관리자 로그인 및 진행자 권한 제한, 참가자 본인 준비 상태, 기존 기기 ID 탈취 제한, 소켓별 입력/입장 제한, debug API 차단. CI 검증 전. 관리자 스마트폰 리모컨은 별도 구현 필요.
- P1-B2: IP/세션 단위 분산 제한, HTTPS/WSS, 프록시 Origin 검증, 만료/재시작/다인 검증 및 배포 호스트 결정. HTTP는 신뢰된 테스트 LAN 전용.
- P2: 한글 UI, TV/휴대폰 실브라우저·실기기 확인, 낭만페이지 독립 진입 링크, 8/20명 동시 시험.
- 서버는 메모리 상태로 시작하며 재시작 시 복구/영구 저장은 미구현이다.
- 기존 초대장과 데이터베이스는 변경하지 않는다.
