# 청명역 0.9.0 · 승강장의 한도윤

[게임에서 만나기](../../index.html#survivor) · [Windows 실행 파일](../../Cheongmyeong.exe) · [배포용 ZIP](../../review/survivor/Cheongmyeong-Windows-x64.zip) · [20초 영상](../../review/survivor/encounter.mp4) · [4K 근접 화면](../../review/survivor/meeting-4k.jpg)

![승강장 벤치에서 하는 대화](../../review/survivor/meeting.jpg)

## 플레이

첫 화면의 **생존자 만나기**로 대화에 들어간다. Windows에서는 `Cheongmyeong.exe --survivor`로 바로 시작해도 된다. 여기서 대화를 마치면 자유 탐색으로 이어진다. **Tab**으로 처음 화면에 돌아간다. 이 경로에서는 기존 이야기와 앨범을 저장하거나 초기화하지 않는다.

이야기로 시작하면 [무너진 벽 아래 첫 벤치](../../review/survivor/seat.jpg)에 시설반 출신 한도윤이 있다. 가까이서 [얼굴을 바라볼 때](../../review/survivor/offer.jpg)는 **Space**로 말을 걸 수 있다. 화면의 질문을 누르거나 **1**과 **2**를 사용한다. **Esc**로 마치면 직전 위치와 확대 배율이 복원된다. 시선을 옆자리로 내리면 [수신기 집기](../../review/survivor/receiver.jpg)가 뜬다. 수신기를 먼저 챙겨도 된다.

도윤은 계속 앉아 있는 인물이다. 진행에 따른 대사는 [여덟 단계와 귀항 후](../../src/survivor/dialogue.mjs)까지 총 아홉 경우다. 대화는 선택 사항이며 별도 보상이나 저장 필드는 없다. 더빙은 없다. 한글 모음과 문장부호로 입술과 턱의 움직임을 근사한다. 생존자가 걸어 다니거나 플레이어를 따라오는 동작은 포함하지 않았다.

## 장면과 모형

- [원본 인물](../../review/face/Cheongmyeong.glb)의 목과 머리, 눈, 수염, 머리카락과 표정 변형을 사용했다. 실제 인물을 스캔한 자료는 없다. [제작 자료와 사용 조건](../face/SOURCES.md)을 보관했다.
- [착석 모형](tailor.py)은 좌석 경사와 무릎 위치에 맞춰 장갑, 주름진 작업복, 반사띠, 배낭, 주머니와 끈 달린 작업화를 구성한다. 얼굴, 의자와 바닥을 포함한 64방향 광선으로 접촉부의 가림 정도를 계산한다. [좌석 기준점과 신발 충돌 범위](../../src/survivor/seat.mjs)는 걷기와 대화에서 공유한다.
- [변환 도구](pack.mjs)는 4K 피부색과 보조 텍스처, 정점, 표정, 거리별 인덱스를 [9,239,639바이트 자료](../../assets/survivor.bin)에 묶는다. 게임은 이 자료를 내장한다. 모델 원본과 Python은 실행에 필요하지 않다.
- [본편 렌더러](../../src/survivor/resident.mjs)는 화면에서 얼굴이 차지하는 크기에 따라 4단계로 세부 묘사를 바꾼다. 경계에서 단계가 반복해서 바뀌지 않도록 전환 폭을 두었다. 주 시점, 물 반사, 손전등과 환경 반사는 각자 필요한 단계를 선택한다. [카메라 검사](../../review/survivor/verification.json)에서 주 시점의 인물 삼각형 수는 가까운 쪽부터 311,839, 104,553, 31,035, 7,304개였다. 뒤돌았을 때는 0개였다.
- [시선과 표정](../../src/survivor/performance.mjs)은 플레이어의 위치와 손전등, 전력, 대사에 반응한다. [머리카락 그림자](../../src/survivor/shade.mjs)는 얼굴 근처만 다시 그리고, [대화 카메라](../../src/survivor/conversation.mjs)는 실제 승강장에서 인물의 눈높이로 움직인다. 배경은 깊이 정보를 이용해 도윤 뒤쪽만 흐린다. 모바일 검사는 데스크톱 Chrome의 터치 에뮬레이션을 이용했다.

## 검사 결과

[Windows판 검사](../../review/survivor/windows.json)는 일반 메뉴, 압축 해제한 사본, 첫 수신기부터 강나루 승선권까지의 진행과 재실행을 포함한다. 테스트 프로필은 일반 플레이 기록과 분리되어 있다. [플레이 영상](../../review/survivor/encounter.json)은 본편을 고정 시간 간격으로 600프레임 촬영하고 같은 게임의 발걸음과 환경음을 오프라인으로 합성했다. 영상은 실시간 성능 측정에 쓰지 않았다.

| RTX 5080에서 측정한 구간 | 해상도 | 평균 FPS | 프레임 시간 95백분위 |
| --- | --- | ---: | ---: |
| 0.8.0 EXE 승강장 걷기 | 1920 × 1080 | 144.00 | 7.0 ms |
| 0.9.0 EXE 승강장 걷기 | 1920 × 1080 | 144.00 | 7.0 ms |
| 0.9.0 Chrome 대화 | 1920 × 1080 | 143.99~144.00 | 7.0 ms |
| 0.9.0 Chrome 대화와 손전등 | 1920 × 1080 | 142.10~144.00 | 7.0 ms |
| 0.9.0 Chrome 대화 | 3840 × 2160 | 143.99 | 7.0 ms |
| 0.9.0 Chrome 대화와 손전등 | 3840 × 2160 | 136.65 | 13.8 ms |

[Windows 및 1080p 기록](../../review/survivor/performance.json) · [첫 1080p 근접 측정](../../review/survivor/first-close.json) · [4K 기록](../../review/survivor/uhd.json)

EXE는 같은 승강장 코스를 8초씩 구버전, 신버전, 신버전, 구버전 순으로 돌았다. Chrome은 각 조건마다 1080p에서 300프레임씩 두 차례, 4K에서 428프레임을 모았다. 표의 값은 렌더 루프 호출 간격을 기준으로 한다. 144Hz 상한과 장치 부하에 영향을 받는다. 이 짧은 구간으로 전체 게임이나 다른 GPU의 성능을 예측할 수는 없다.

표시 상한 아래의 비용 차이도 알아보기 위해 1080p의 같은 거리에서 카메라를 좌우로 돌리며 18프레임마다 GPU 결과를 읽었다. 준비 구간을 뺀 조건별 12묶음에서 장면 전체의 프레임당 소요 시간 중앙값은 최고 세부 단계 고정 시 1.8805ms, 거리별 적용 시 1.7722ms였다. 이때 인물은 311,839개에서 31,035개 삼각형으로 바뀌었다. 이 값에는 CPU 제출과 마지막 픽셀 읽기가 포함된다.

## 다시 만들기

기본 빌드는 저장된 `assets/survivor.bin`을 쓴다. 형상을 변경할 때만 `npm.cmd run build:survivor`를 먼저 실행한다. 변환에 사용한 환경은 Python 3.13, NumPy 2.5.4, SciPy 1.16.3, embreex 4.4.0.post1, Node 22, Chrome이다. 일반 빌드와 Windows 도구는 [프로젝트 안내](../../README.md)에 정리했다.

```powershell
npm.cmd run build:win
npm.cmd test
npm.cmd run check:survivor
npm.cmd run record:survivor
node tools/survivor/ultra.mjs
npm.cmd run package:win
```

`check:survivor`는 키보드와 터치, 포인터 잠금, 저장 분리, 아홉 대화 상태, 좌석과 수신기 구분, 확대 복귀 및 거리별 표시를 검사한다. `record:survivor`는 Chrome과 FFmpeg를 사용한다. 아래 검사는 GPU를 공유하지 않도록 하나씩 실행한다. 성능 비교용 첫 인수에는 보관한 0.8.0 실행 파일을 지정한다. [이전 ZIP](../../review/craft/Cheongmyeong-Windows-x64.zip)에서 실행 파일을 별도 위치로 꺼내 쓸 수 있다.

```powershell
node tools/windows/run.mjs npc-smoke --task=smoke --width=1920
node tools/windows/run.mjs npc-story --task=story --width=1920
node tools/windows/run.mjs npc-resume --task=resume --width=1920
$env:CM_EXE = (Get-Content -LiteralPath .work/win/standalone.txt -Encoding UTF8 -Raw).Trim()
node tools/windows/run.mjs npc-standalone --task=smoke --width=1920 --survivor
Remove-Item -LiteralPath Env:CM_EXE
node tools/survivor/bench.mjs .work/survivor/base/Cheongmyeong.exe
node tools/survivor/verify.mjs
```

[최종 검사](verify.mjs)는 실행 파일의 HTML, 영상, 브라우저 검사와 실제 실행 기록을 빌드 해시로 연결한다. 새 버전을 측정할 때에는 이 문서의 수치도 새 기록에 맞춰 갱신한다.
