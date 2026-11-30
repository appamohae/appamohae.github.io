# 🧰 아빠 도구함

아이와 함께 쓰려고 만든 작은 웹 도구 모음. 설치 없이 브라우저에서 열고, 홈 화면에 추가하면 앱처럼 쓴다.

- 👉 https://appamohae.github.io
- 만든 이야기: [네이버 블로그 「아빠 도구함」](https://blog.naver.com/amateurism-)

## 도구
- **따라 말하기** — 유튜브 영어 동요를 문장마다 끊어 듣고 따라 말하기·녹음 ([열기](https://appamohae.github.io/shadow/))
- **영어 자판 놀이** — 그림을 보고 자판에서 알파벳을 찾아 누르기 ([열기](https://appamohae.github.io/keyquest/))
- **영어 듣기 놀이** — 소리를 듣고 세 그림 중 맞는 것 고르기 ([열기](https://appamohae.github.io/listenpick/))
- **로봇 길 찾기** — 화살표 카드를 순서대로 놓아 로봇을 별까지 보내는 코딩 놀이 ([열기](https://appamohae.github.io/robotpath/))

## 만든 방식
- 서버 없음. 기록은 각 기기 브라우저 저장소(localStorage)에만 남고 어디로도 보내지 않는다. 폰을 바꿀 땐 백업 파일로 옮긴다.
- 공용 엔진 `dosa.js` 가 각 도구의 로직을 돌린다. 원래 Google Apps Script 로 만든 집 웹앱의 서버 코드를 고치지 않고 브라우저에서 그대로 실행하도록
  PropertiesService·UrlFetchApp 등을 흉내 냈다(가족 동기화가 필요하면 구글 시트 사본을 저장소로 붙일 수 있게 길만 남겨 둠).
- 홈 화면 앱(PWA) · 오프라인 캐시(서비스 워커) · GitHub Pages 무료 호스팅.
