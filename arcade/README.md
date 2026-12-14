# 낭만오락실 P1-B2 — 공개 배포 준비

P0 CI #49206523136 성공: Open Party Lab 게임 시나리오 22/22, 연결 테스트 17개 통과·4개 미실행, Air Jam 통과. 메인 후보를 Open Party Lab으로 선정한다.

기존 Astro 사이트와 분리된 Node 22 / Socket.IO 서버, TV와 컨트롤러 정적 빌드를 한 컨테이너에서 제공한다. Tap Race, Light Trails 고정 커밋 포함. 원본 소스와 라이선스/NOTICE를 이미지에 유지한다. 아직 공개 배포하지 않는다. 게임 에셋의 개별 권리 검토가 끝나기 전에는 이미지 외부 배포 금지.

## 개발 PC 테스트 (Docker 필요)
저장소 루트에서: 관리자 비밀번호는 32자 이상의 무작위 문자열을 로컬 환경변수 NANGMAN_ADMIN_SECRET에 설정 (소스에 저장 금지).
```sh
docker build -t nangman-arcade:dev arcade
docker run --rm -e NANGMAN_ALLOW_INSECURE_LAN=1 -e NANGMAN_ADMIN_SECRET -p 127.0.0.1:3000:3000 -e PUBLIC_CONTROLLER_ORIGIN=http://127.0.0.1:3000/controller nangman-arcade:dev
```
PC 브라우저 http://127.0.0.1:3000/nangman-admin 에서 로그인 후 방 생성. 동일 PC의 브라우저 탭으로 참가 가능.
신뢰하는 사설 Wi-Fi에서 실제 휴대폰 시험 시 PC의 LAN IPv4를 예컨대 192.168.1.20 대신 실제 값으로 넣는다. 
```sh
docker run --rm -e NANGMAN_ALLOW_INSECURE_LAN=1 -e NANGMAN_ADMIN_SECRET -p 192.168.1.20:3000:3000 -e PUBLIC_CONTROLLER_ORIGIN=http://192.168.1.20:3000/controller nangman-arcade:dev
```
PC와 휴대폰이 같은 Wi-Fi에 있고 방화벽 및 AP 격리가 허용해야 한다. TV는 PC HDMI 연결로 사용 가능. 터치 위주 게임만 검증한다. HTTP LAN에서는 일부 센서와 마이크 권한이 제한된다. 공용 인터넷 포트 포워딩 금지.

## 남은 배포 게이트
- P1-A CI #49208532992 통과: 실제 호스팅 번들, 자산 MIME, QR URL, 실시간 경기.
- P1-B1: 관리자 로그인 및 진행자 권한 제한, 참가자 본인 준비 상태, 기존 기기 ID 탈취 제한, 소켓별 입력/입장 제한, debug API 차단. CI #49209078293 통과. 관리자 스마트폰 리모컨은 별도 구현 필요.
- P1-B2: 동일 Origin 검사, 메시지 크기 제한, 프로세스/IP별 입장 제한, HTTPS 기본 강제, Caddy 프록시 구성, 15 소켓 동시 경기 테스트 추가. CI 검증 전. 실제 브라우저/실기기, 분산 제한, 영구 저장, 서버 호스트 및 DNS는 미완료. HTTP는 명시적으로 허용한 테스트 LAN 전용.
- P2: 한글 UI, TV/휴대폰 실브라우저·실기기 확인, 낭만페이지 독립 진입 링크, 15명 동시 시험.
- 서버는 메모리 상태로 시작하며 재시작 시 복구/영구 저장은 미구현이다.
- 기존 초대장과 데이터베이스는 변경하지 않는다.

## HTTPS/WSS 배포 구성 (미실행)
도메인 DNS A/AAAA를 운영 서버에 연결하고 80/443만 열기. 환경변수 NANGMAN_DOMAIN과 무작위 NANGMAN_ADMIN_SECRET을 설정한 뒤 arcade 디렉터리에서 docker compose up -d --build. Caddy가 TLS 인증서와 WebSocket 프록시를 처리한다. 앱 포트 3000은 외부에 직접 공개하지 않는다. 동일 IP/공유 프록시 입장 버킷은 최대 120개, 전체 프로세스 240개로 시작하며 여러 인스턴스 간 공유하지 않는다. 운영자 리모컨과 공개 서비스 배포는 별도 검증 후 진행한다.

## P2-A 한글 UI 초안
한국어는 현재 엔진의 en 전송 로케일을 유지한 전용 UI 오버레이로 적용한다. 메인·대기실·입장·게임 메뉴의 주요 문구 및 두 게임 이름을 번역했다. 게임 내 일부 문구, 보조 UI 및 접근성 언어 표기는 아직 영문일 수 있다. 정식 ko 로케일 및 실브라우저 검증은 다음 단계. public/nangman/arcade/index.html은 연결 전 안내 페이지이며 운영 주소 확정 전에는 기존 낭만페이지 메뉴에 공개하지 않는다. 두 게임 모두 최대 15명으로 변경하고 게임방도 15명으로 제한한다. 진행자 화면은 인원에 포함하지 않는다. 모든 후속 게임은 15명 동시 경기·결과 및 UI 검증을 통과해야 한다. 인원별 설정 제한이 별도로 존재하면 도입 전 수정·검증한다. 현재 CI 재검증 전이며 실제 브라우저/휴대폰 15대 실측은 미실시.
