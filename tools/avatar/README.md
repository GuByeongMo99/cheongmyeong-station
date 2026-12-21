# 청명역 0.11.0 플레이어

보행과 시선이 바뀐 부분, 입력 재현, 프레임 비교와 한계는 [0.11.0 동작 검사](../motion/README.md)에 정리했다. 이 문서의 `review/` 링크는 제작 PC에서 검사를 수행하면 생성된다.

## 플레이

처음 화면은 청명역의 무너진 벽과 승강장을 실시간으로 그린다. 메뉴 카메라가 작동하는 동안 인물과 발밑 그림자, 수면에 비친 인물, 인물용 초점 효과를 끈다. **이야기 시작**, **이어서 하기**, **자유 탐색**으로 역에 들어가면 도윤의 1인칭 시야로 걷는다. 메뉴에서 **한도윤 살펴보기**를 직접 선택하면 별도로 얼굴과 전신을 볼 수 있다. 이 화면은 저장을 바꾸지 않는다.

- **F4** 또는 휠 클릭으로 1·3인칭을 오간다. 이야기 도보 중에는 **V**도 쓸 수 있다. 수첩의 V는 사진첩, 자유 탐색의 V는 기존 물 효과를 유지한다.
- **F**로 손전등을 켠다. 3인칭에서 정지하고 불을 끄면 마우스와 Q·E로 몸 주위를 돌아볼 수 있다. 걸음을 떼면 몸이 실제 이동 방향을 따라간다. 불을 켠 채로 옆걸음을 걸으면 손전등이 조준 방향을 유지한다.
- 벤치에 남은 수신기를 Space로 집으면 1인칭에서는 손에 들린 화면을, 3인칭에서는 배낭에 달린 장비를 확인할 수 있다. 수신기를 획득한 기존 저장으로도 장비가 복원된다.
- 해솔호는 **C**로 조타석과 외부 카메라를 전환한다. 강나루에서 하선하면 다시 도보 조작을 사용한다.

## 시작 화면만 빠르게 확인하기

완성된 `index.html`이 있으면 루트 폴더에서 `node tools/avatar/entry.mjs`를 실행한다. 격리된 Chrome 프로필에서 새 게임과 저장 후 재실행을 차례로 확인한다. 시점 전환까지 검사할 때는 `npm.cmd run check:survivor`를 쓴다.

시작 화면 검사는 페이지가 열리기 전부터 WebGL의 인물용 셰이더 사용을 기록한다. 인물의 피부와 옷, 얼굴, 그림자를 그릴 때 쓰는 공통 정점 셰이더를 기준으로 판별한다. 로딩 중 미리 그리는 작업이 화면 밖 렌더 대상에서만 이뤄지는지 확인하고, 메뉴가 표시되는 동안 모든 렌더 대상에서 인물 그리기 횟수가 0인지 검사한다. 별도로 3인칭과 인물 살펴보기를 켜서 같은 검사가 인물을 실제로 감지하는지도 확인한다. [기록](../../review/doyun/startup.json)의 `firstFrames`는 첫 메뉴에서 관찰한 브라우저 프레임 수이고 `titleActor`는 메뉴에서 발견한 인물 그리기 횟수다. 이 검사를 성능 측정과 동시에 실행하면 안 된다.

## 구현 구조

- `tools/survivor/pack.mjs --player`는 기존 한도윤의 얼굴 형상과 표정 데이터를 사용한다. `tools/avatar/uniform.py`가 작업복, 장갑, 배낭, 신발과 손전등을 만든다. 16개 관절에 부위별로 두 가중치를 기록했다. 인물 파일은 `assets/doyun.bin`이다. 이전 버전에서 벤치에 앉았던 인물 파일은 보존하고 이번 배포에는 넣지 않는다.
- `src/survivor/pose.mjs`는 실제 이동 거리에서 나온 보폭과 접지 시점에 양발과 양팔을 맞춘다. 선로와 계단의 단차를 발에 적용하고, 발목까지 두 마디 역운동학으로 연결한다. 조타할 때는 해솔호 운전대의 크기와 기울기를 공유한다.
- `src/survivor/camera.mjs`는 3인칭에서 카메라 경로를 검사한다. 어깨 옆 장애물은 옆으로 기운 거리를 줄이고, 등 뒤 기둥은 렌즈를 몸 가까이 당긴다. 더 좁은 곳은 잠시 1인칭으로 본다. 확대·관찰에서도 실제 눈높이를 사용한다.
- `src/survivor/resident.mjs`의 한 인물을 시점과 반사 패스마다 다르게 그린다. 1인칭 정면에서 화면에 보이지 않는 옷은 그리지 않는다. 수신기는 원래 소품의 정점과 재질을 공유한다. 근거리 햇빛 그림자는 작은 깊이 맵으로 계산하고 발뒤꿈치와 발끝 아래의 접촉 그림자를 따로 계산한다.

## 재현

루트 폴더에서 PowerShell로 실행한다. 완성된 인물 파일을 쓴다. `npm.cmd run build:survivor`는 로컬 원본으로 모델을 다시 만드는 경우에만 별도로 실행한다. 인물 재생성에는 기존 얼굴 모델과 Python·NumPy 등 [인물 제작 환경](../survivor/README.md)이 필요하다.

```powershell
npm.cmd test
npm.cmd run build:win
npm.cmd run package:win
node tools/avatar/entry.mjs
npm.cmd run shots:survivor
node tools/avatar/check.mjs index.html .work/avatar/release review/doyun/verification.json
node tools/check-adventure.mjs index.html .work/avatar/release-follow 1440 810 --third
npm.cmd run record:survivor
```

시점별 실행 파일 측정은 각각 단독으로 진행한다. 테스트 프로필은 사용자 게임 저장과 분리된다. 아래 일괄 검증은 ZIP에서 추출한 EXE의 경로를 기록한 `.work/win/standalone.txt`와 기존판 8초 측정본을 사용한다.

```powershell
$env:CM_EXE=(Get-Content -Encoding utf8 -Raw .work/win/standalone.txt).Trim()
node tools/windows/run.mjs doyun-smoke --width=1920 --task=smoke
node tools/windows/run.mjs doyun-route --width=1920 --task=walk --duration=64 --runs=1 --quality=native
node tools/windows/run.mjs doyun-follow --width=1920 --task=follow --duration=64 --runs=1 --quality=native
node tools/windows/run.mjs doyun-retest --width=1920 --task=walk --duration=8 --runs=3 --quality=native
node tools/avatar/first-reflection.mjs .work/motion/verified-0100
npm.cmd run bench:survivor
node tools/windows/run.mjs doyun-story --width=1920 --task=story
node tools/windows/run.mjs doyun-resume --width=1920 --task=resume
node tools/avatar/verify.mjs
Remove-Item -LiteralPath Env:CM_EXE
```

`first-reflection.mjs`는 이번 검증에서 이전 배포판의 `.work/motion/verified-0100/doyun-retest.json`과 대조한다. 다른 컴퓨터에서는 첫 인수에 비교용 `doyun-retest.json`을 보관한 폴더를 지정할 수 있다.

[플레이 영상](../../review/doyun/Doyun.mp4)은 내장 환경음과 실제 조작 코드를 이용해 30fps로 녹화한 장면 모음이다. 수신기를 찾는 승강장, 침수 선로, 강 위의 조타석을 이어 편집했다. 영상 프레임 속도와 실시간 게임 성능 측정은 독립적이다.

[검사 결과](../../review/doyun/validation.json)에는 EXE와 ZIP의 해시, 장면별 상태, 실행 파일로 걸은 기록, 하선과 재실행 후 저장 검사 결과를 남긴다. [거리별 모델 비교](../../review/doyun/performance.json)는 동일한 입력과 카메라로 최고 해상도 모델 고정과 자동 선택을 교대로 실행한다. 24프레임씩 묶어 마지막 픽셀 읽기까지 잰 벽시계 시간이다. 결과의 영역 오차는 배경을 포함한 고정 화면 사각형에서 계산한다.

## 이전판 0.10.0 배포 당시의 측정 기록

Windows x64와 GeForce RTX 5080에서 1920×1080 원본 해상도로 EXE를 실행했다. 각 시점에서 같은 이동 입력으로 64초간 169걸음씩 걸었다. 물을 밟는 구간과 손전등을 켜는 구간을 포함한다.

| 도보 시점 | 평균 FPS | 가장 느린 1%의 평균 간격을 FPS로 환산 | 95백분위 프레임 간격 | 최장 간격 |
| --- | ---: | ---: | ---: | ---: |
| 기본 1인칭 | 144.00 | 140.76 | 7.0 ms | 7.4 ms |
| 선택 3인칭 | 144.00 | 140.78 | 7.0 ms | 7.4 ms |

두 시점 모두 애니메이션 프레임 콜백이 초당 약 144회 발생했다. 이 수치만으로 실제 모니터에 표시된 프레임 수나 GPU의 처리 한계를 판단할 수 없다.

브라우저에서 같은 3인칭 이동 구간을 반복해 거리별 모델을 비교했다. 자동 선택으로 인물에 사용한 삼각형 수가 374,822개에서 102,828개로 72.57% 줄었다. 24프레임씩 묶어 잰 프레임당 처리 시간의 중앙값은 2.2062 ms에서 2.0709 ms로 6.13% 줄었다. 같은 장면의 인물 주변을 포함한 564×1080 영역에서 RGB 채널당 절대 차이의 평균은 0~255 범위에서 0.61이었다. 이 비교는 해당 구간에만 적용된다.

## 이전판 0.10.0에서 해결한 첫 반사 지연

1인칭으로 출발한 뒤 약 1초가 지나 몸을 낮출 때, 승강장의 물웅덩이가 시야 뒤쪽에 숨은 인물을 처음 그렸다. 같은 길을 반복하면 두 번째부터 증상이 사라졌다. 144분의 1초 간격으로 입력을 재생해 146번째 프레임에서 반사 패스가 피부, 눈, 머리카락, 옷을 처음 사용한다는 점을 확인했다.

로딩 중 이미 쓰는 1×1 렌더 대상에서 반사에 필요한 거리 단계와 그림자용 형상, 가까운 옷을 먼저 그렸다. 이후 인물 표시와 그림자 상태를 초기화한 다음 승강장 전경을 띄운다. 광원 프로그램을 미리 컴파일해도 첫 드로우에 필요한 재질과 정점 버퍼 준비가 남을 수 있다.

Windows x64, GeForce RTX 5080, 1920×1080 원본 해상도로 실행 파일별 8초 경로를 세 번씩 측정했다. 각 파일을 실행한 직후 한 번, 같은 프로세스에서 두 번 더 반복한 결과다.

| 시점 | 1회 최장 프레임 | 2회 | 3회 |
| --- | ---: | ---: | ---: |
| 첫 반사에서 준비 | 41.7 ms | 7.1 ms | 7.2 ms |
| 로딩 중 준비 | 7.1 ms | 7.1 ms | 7.1 ms |

이번 `review/doyun/first-reflection.json`은 예열을 유지하는 두 버전의 비교다. 위 표는 예열을 도입하던 시점의 과거 기록이다. 이 수치는 해당 하드웨어에서 측정한 애니메이션 프레임 콜백 사이의 간격이다. 같은 문제가 다시 나타나면 최초 실행과 반복 실행을 따로 기록하고 이전 프레임의 CPU 시간을 먼저 확인한다. 첫 사용 위치가 똑같은지, 실제 주 카메라와 반사·그림자 중 어느 카메라에서 해당 재질을 처음 그리는지 확인한다. 로딩 시간은 여기서 한 번씩만 기록해 개선 여부를 판단하지 않았다.
