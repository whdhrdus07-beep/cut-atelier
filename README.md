# Cut Atelier · 편집 레시피 아틀리에

애프터이펙트·프리미어 프로에서 쓰는 익스프레션, 프리셋, 단축키, 연출 레시피를 한곳에 모아 두고
실시간 미리보기로 확인한 뒤 한 번에 복사해 쓰는 웹앱입니다.

**Live → https://whdhrdus07-beep.github.io/cut-atelier/** *(GitHub Pages)*

## 무엇이 들어 있나

상단 탭으로 두 화면을 오가요. **🎬 편집 레시피**는 아래 표의 익스프레션·프리셋, **🎭 묘사 장면**은 영상·대본에 쓸 장면과 연출 패턴을 모아 둡니다.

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

- **상단 탭 전환** — `🎬 편집 레시피` | `🎭 묘사 장면`
- **라이브 모션 프리뷰** — 카드마다 실제 수식 그대로 움직이는 캔버스 미리보기 (재생/일시정지)
- **슬라이더 ↔ 코드 연동** — `freq`, `amp`, `fps` 등을 움직이면 미리보기와 코드 안의 숫자가 같이 바뀌고, 바뀐 값 그대로 복사됩니다
- **원클릭 코드 복사** — 클립보드 권한이 막힌 환경에서는 자동으로 대체 복사
- **검색 · 툴 필터 · 즐겨찾기(★)**
- **＋ 새 코드 추가** — localStorage에 저장, JSON 내보내기/불러오기로 백업
- **구글 시트 연동** — 연결해 두면 `＋ 새 코드`가 로컬과 시트에 같이 저장되고, 어디서 열어도 `↻ 시트 새로고침`으로 같은 레시피를 불러옵니다
- **패밀리 사이트 바** — 무료 허브 · 빌드잇 허브 · 컷 아틀리에를 위/아래에서 바로 오감
- **반응형 다크 스튜디오 테마** — 모바일 1열 / 데스크톱 2~3열, `prefers-reduced-motion` 존중

### 🎭 묘사 장면

- **시드 장면 3개** — 1호 `화장실에 좀비 확인 후 바로 문 닫기`(AI 드라마 · 세상이 망하니 살맛납니다), 그리고 일반 연출 패턴 2개
- **검색** — 제목·출처·상황/대사·연출 포인트·태그를 한 번에
- **태그 필터 칩 + 즐겨찾기(★)**, 카드 태그를 눌러 그 태그만 보기
- **＋ 새 장면** — 제목·출처·태그·상황·대사·연출 포인트를 추가·수정·삭제 (`cutAtelier.scenes.v1`에 저장)
- **장면 복사** — 상황·대사·포인트를 정리된 텍스트로 클립보드에
- **JSON 백업/복원** — 레시피와 묘사 장면을 한 파일에 함께 담고, 예전 백업 파일(장면 없음)도 그대로 읽어요

## 구조

```
index.html                  # 화면 (HTML + CSS + JS, 외부 의존성 없음)
apps_script/atelier.gs      # 구글 시트에 붙여 넣는 Apps Script (웹 앱)
```

빌드 과정이 없습니다. `index.html`을 열거나 아무 정적 호스팅에 올리면 그대로 동작합니다.

```bash
python3 -m http.server 8000   # 로컬 확인
```

## 구글 시트 연동 (한 번만 준비)

1. 시트 **「Cut Atelier 레시피」** — https://docs.google.com/spreadsheets/d/1GOJVMjmUNXNnHUTbZhhy90Nom3zjKPsUPIlQggDEhG8/edit
   `시트1` 탭 머리글: `id · title · tool · category · property · desc · code · note · createdAt`
2. 시트에서 **확장 프로그램 > Apps Script** → 기본 `Code.gs`를 지우고 `apps_script/atelier.gs` 내용을 그대로 붙여 넣고 저장
3. `atelier.gs` 위쪽 `var ATELIER_PIN = '여기에_원하는_핀번호';` 의 값을 내 비밀코드로 바꿈
4. **배포 > 새 배포 > 유형: 웹 앱** — 설명 `atelier`, 실행 `나`, 액세스 `모든 사용자` → 나온 `.../exec` 주소 복사
5. Cut Atelier 화면의 **🔗 시트** 버튼에 주소와 비밀코드를 넣고 저장

- 읽기(목록)는 비밀코드 없이 열려 있고, **쓰기(추가·수정·삭제)만 비밀코드**로 막습니다.
- 비밀코드는 브라우저 localStorage(`cutatelier.v1.sheet.pin`)에만 저장되고, 한 번 넣으면 칸이 접히고 `🔑 코드 변경`만 남습니다.
- 시트에 못 보낸 코드는 `cutatelier.v1.outbox`에 담아 두었다가, 연결이 되면 다음 새로고침 때 다시 보냅니다.
- 같은 `id`로 다시 보내면 새 줄을 만들지 않고 그 줄을 고칩니다.

## 메모

- 새로 추가한 코드와 즐겨찾기는 브라우저 localStorage(`cutatelier.v1.*`)에 남습니다. 기기를 바꾸면 시트 연동이나 내보내기 → 불러오기로 옮기세요.
- 시드 레시피는 `index.html`의 `SEED` 배열에 있습니다.
