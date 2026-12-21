# 청명역 소개 영상

[완성본](../../청명역_프로젝트_소개.mp4)은 1분 40초, 1920 × 1080, 초당 30장이다. 역의 구조와 소리는 [직접 걷는 청명역](../../index.html)에서 가져왔다. 영상에 쓰인 카메라 초점과 노출, 제목, 자막, 색 보정, 음악과 손전등 스위치 소리는 영화용으로 따로 만들었다. 게임 파일은 바뀌지 않는다.

| 시작 | 장면 |
| --- | --- |
| 00:00 | 물에 비친 천장과 실제 천장 |
| 00:07.5 | 청명역 전경과 역명판 |
| 00:17.5 | 승강장과 벤치 |
| 00:28.3 | 회색 모형, 재질과 햇빛, 반사된 빛을 같은 움직임으로 비교 |
| 00:40 | 무너진 벽 옆면과 천장 철근 |
| 00:50.8 | 꺼진 형광등 두 곳 |
| 00:57.5 | 계단을 올라 철문 앞에서 돌아본 승강장 |
| 01:09.2 | 승강장 끝과 선로로 내려가는 계단 |
| 01:17.5 | 터널 입구에서 손전등을 켜고 안으로 걷는 구간 |
| 01:28.3 | 선로에서 올려다본 천장과 조작 안내 |

## 영상 다시 만들기

프로젝트 루트에서 실행한다. 프로젝트의 Node.js 패키지, Chrome, FFmpeg와 ffprobe, Python의 NumPy·SciPy·SoundFile, Noto Serif KR와 Pretendard 글꼴을 사용한다. 재생 검사는 Chrome과 Edge에서 한다.

```powershell
node tools/film/capture.mjs --proof
node tools/film/capture.mjs
node tools/film/capture.mjs --audio
python tools/film/score.py
node tools/film/graphics.mjs
node tools/film/finish.mjs
node tools/film/verify.mjs
node tools/film/play.mjs .work/film/master.mp4 --complete
```

중간 파일은 모두 `.work/film/`에 쓴다. 새로 만든 `master.mp4`를 확인한 뒤 원하는 이름으로 복사하면 된다. 기존 완성본은 자동으로 교체하지 않는다.

## 부분 수정

- 카메라와 각 장면의 길이는 `sequence.mjs`에 있다. 예를 들어 `node tools/film/capture.mjs wire`는 빈 소켓이 보이는 장면만 다시 찍는다. 동선을 바꾸면 소리와 화면이 계속 일치하도록 `--audio`부터 이어서 실행한다.
- 한글 문구와 표시 시간은 `graphics.mjs`에 있다. 글만 바꿀 때는 이 단계부터 다시 실행한다. `--proof`를 붙이면 먼저 예시 화면만 저장한다.
- `score.py`에서 분당 72박으로 음악을 합성한다. 선율과 역 안의 소리를 다시 섞을 때는 이 파일을 실행하고 `finish.mjs`로 합친다.
- `verify.mjs`는 모든 프레임을 읽고 영상 길이와 장면 이동 지점, 음량, 정지나 암전, 원래 소리와의 시간 차이를 확인한다. `play.mjs`는 소리를 끈 브라우저에서 구간 이동과 재생을 확인한다.
