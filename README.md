# Cut Atelier · 편집 레시피 아틀리에

애프터이펙트·프리미어 프로에서 쓰는 익스프레션, 프리셋, 단축키, 연출 레시피를 한곳에 모아 두고
실시간 미리보기로 확인한 뒤 한 번에 복사해 쓰는 웹앱입니다.

**Live → https://whdhrdus07-beep.github.io/cut-atelier/** *(GitHub Pages)*

## 무엇이 들어 있나

| # | 레시피 | 툴 | 붙이는 곳 |
|---|--------|----|-----------|
| 01 | 부유하는 카메라 쉐이킹 | After Effects | Position |
| 02 | 천천히 랜덤좌표 두둥실 부유 | After Effects | Position |
| 03 | 자연스러운 손떨림 (Wiggle) | After Effects | Position |
| 04 | 스톱모션 프레임 드랍 (Posterize Time) | After Effects | Position |
| 05 | 탄성 바운스 착지 (Inertial Bounce) | After Effects | Position |
| 06 | 무한 회전 (Time Rotation) | After Effects | Rotation |
| 07 | 속도 램프로 슬로우모션 만들기 | Premiere Pro | 클립 전체 |
| 08 | 컷 편집 단축키 8개 | Premiere Pro | 편집 전반 |
| 09 | 카메라 흔들림 3콤보 | 연출·팁 | Null → 장면 |
| 10 | 익스프레션 붙이는 기본기 5 | 연출·팁 | Alt+클릭 |

## 기능

- **라이브 모션 프리뷰** — 카드마다 실제 수식 그대로 움직이는 캔버스 미리보기 (재생/일시정지)
- **슬라이더 ↔ 코드 연동** — `freq`, `amp`, `fps` 등을 움직이면 미리보기와 코드 안의 숫자가 같이 바뀌고, 바뀐 값 그대로 복사됩니다
- **원클릭 코드 복사** — 클립보드 권한이 막힌 환경에서는 자동으로 대체 복사
- **검색 · 툴 필터 · 즐겨찾기(★)**
- **＋ 새 코드 추가** — localStorage에 저장, JSON 내보내기/불러오기로 백업
- **반응형 다크 스튜디오 테마** — 모바일 1열 / 데스크톱 2~3열, `prefers-reduced-motion` 존중

## 구조

```
index.html      # 단일 파일 (HTML + CSS + JS, 외부 의존성 없음)
```

빌드 과정이 없습니다. `index.html`을 열거나 아무 정적 호스팅에 올리면 그대로 동작합니다.

```bash
python3 -m http.server 8000   # 로컬 확인
```

## 메모

- 새로 추가한 코드와 즐겨찾기는 브라우저 localStorage(`cutatelier.v1.*`)에 남습니다. 기기를 바꾸면 내보내기 → 불러오기로 옮기세요.
- 시드 레시피는 `index.html`의 `SEED` 배열에 있습니다.
