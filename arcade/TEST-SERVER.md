# 낭만오락실 독립 테스트 서버

[Render 무료 테스트 서버 생성](https://render.com/deploy?repo=https%3A%2F%2Fgithub.com%2Fgoodclubmaker-star%2Fclubmakers-site%2Ftree%2Fgpt%2Fnangman-arcade-p0-20261214)

이 링크는 배포 시작 버튼이며 실제 운영 주소가 아니다. Render 로그인 및 GitHub 연결/서비스 생성 승인 필요. 서비스는 싱가포르 무료 단일 인스턴스, Docker, HTTPS, /health, 자동 배포 OFF, 무작위 256-bit 관리자 암호 생성으로 구성된다. 현재 main, 기존 myclubmakers.com, Supabase, DNS는 변경하지 않는다. 별도 새 서버만 생성한다.

1. 위 링크에서 Render 계정으로 로그인하고 Blueprint의 낭만오락실 서비스와 Free 플랜을 확인한다. 추가 결제 또는 기존 서비스 변경은 하지 않는다.
2. 배포가 완료되어 Live/Ready 상태가 되면 실제 할당된 onrender.com 주소를 복사한다. 환경 변수에서 NANGMAN_ADMIN_SECRET을 확인한다(비밀번호는 채팅/공유 문서에 붙이지 않는다).
3. PC에서 실제 HTTPS 주소 뒤에 /nangman-admin을 붙여 관리자 로그인한 다음 게임방을 만들고 QR을 띄운다. 친구는 같은 Wi-Fi일 필요 없이 QR로 접속한다.
4. 첫 리허설: 연타 달리기, 빛의 궤적, 순간포착, 두더지, 불꽃 만들기. 경기 간 연결/점수, 화면과 조작, 실제 QR, 결과 이미지 확인. 16번째 참가자 차단을 서버 테스트에서 확인한 17종만 노출한다.
5. 무료 테스트 인스턴스는 유휴 시 중단되며 재시작/재배포 시 메모리 내 방과 점수는 소실된다. 실제 행사 상시 운영에 무료 환경을 보장하지 않는다. 서버 재시작/배포 중에는 경기하지 않는다. 실사용 검증 전 공개 링크 확산 금지.

## 나중에 사용자 도메인 연결
실제 테스트 서버와 HTTPS를 검증한 뒤에만 arcade.myclubmakers.com을 Render 사용자 도메인으로 등록하고, DNS 관리처에서 Render가 표시한 CNAME 값을 해당 서브도메인에 적용한다. PUBLIC_CONTROLLER_ORIGIN을 https://arcade.myclubmakers.com/controller로 명시 지정하고 재시작한 뒤 해당 도메인만 사용한다. 기존 홈페이지 apex/www/DNS는 건드리지 않는다. 현재 DNS 변경 없음.

## 로컬 대안
기존 README의 Docker LAN 안내 사용. 동일한 신뢰 Wi-Fi에서만 HTTP 허용. 인터넷 포트 포워딩 금지.
