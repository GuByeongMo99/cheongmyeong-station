# 청명역 0.8.0 제작과 검증

[게임 실행](../Cheongmyeong.exe) · [84곳 전후 비교](../review/craft/index.html) · [회전하는 3D 도감](../review/craft/parts.html) · [52초 영상](../review/craft/Cheongmyeong-1080p.mp4) · [수치와 한계](../review/craft/index.html#data)

## 장면을 확인하는 순서

1. [경사로와 차단기](../review/craft/index.html#pontoons)를 연다. 같은 시선에서 빗장의 단면, 경고판 가장자리와 체결부, 쇠기둥 바닥, 경사로 아래로 물이 보이는 위치를 비교한다. 도감에서 [경사로](../review/craft/parts.html#pontoon)와 [경고판](../review/craft/parts.html#closedNotice)을 옆과 아래에서도 살핀다. 게임에서는 노을 항해로 강나루까지 가서 하선한다.
2. 자유 탐색에서 **U**로 배전함에 가서 선로를 보며 움직인다. **K**는 물 가까이 이동하는 키다. 손전등은 **F**, 빛이 드는 쪽으로 고개를 돌려 [천장과 벽이 물에 이어지는지](../review/craft/index.html#whiteout) 확인한다.
3. **I**로 강가에 간다. 창틀, 층 사이 난간과 커튼이 보이는 [아파트](../review/craft/index.html#blocks)를 보며 옆걸음으로 걷는다. 정지, 방향 전환, 확대, 시점 이동을 섞어 잔상이 남는지 확인한다. 비교 영상의 첫 세 구간은 위 순서와 같다.

## 설계와 범위

[등록표](../src/equipment/works.mjs)의 한 키가 도감 한 항목이다. 기존 공방의 소품 10개, 역사·승강장·열차·출구 주변 100개, 강나루 28개, 해솔호 8개로 모두 146개다. 뚜껑을 연 통조림, 파손 상태, 좌우 방향과 길이가 다른 조립체도 포함한다. 같은 모형이 현장에 여러 번 놓여도 한 번만 센다. 경사로처럼 여러 모형이 모여 한 설비를 이루기도 한다. 이 수에 지형이나 개별 자갈, 풀잎, 아파트 한 동씩은 들어가지 않는다.

| 장소 | 구현에서 확인할 부분 | 관련 소스 |
| --- | --- | --- |
| 강나루 | 도장 강재 단면과 접힘, 개폐축, 볼트, 손잡이 틈, 배수 격자, 물에 닿는 부분과 밧줄 | [차단기](../src/equipment/landing.mjs) · [경사로](../src/equipment/gangway.mjs) · [계류](../src/equipment/berth.mjs) · [구명 설비](../src/equipment/rescue.mjs) |
| 해솔호와 매표소 | 배 움직임과 연동되는 본체, 움직이는 조타부, 표면 인쇄, 차양과 창구, 짐 아래 그늘 | [선체 설비](../src/equipment/launch-gear.mjs) · [움직임](../src/engine/launch.mjs) · [매표소](../src/equipment/office.mjs) · [바닥광](craft/deck-light.mjs) |
| 역과 구호소 | 좌판 두께, 다리와 앵커, 수첩 제본과 종이, 천 접힘, 열어 놓은 통조림과 말린 가장자리 | [긴 의자](../src/equipment/platform-seat.mjs) · [수첩](../src/equipment/records.mjs) · [침구](../src/equipment/bedding.mjs) · [배급품](../src/equipment/rations.mjs) |
| 계단과 광장 | 난간 손잡이와 벽 고정구, 셔터 가이드, 기둥·지붕 접합, 화단 테두리, 통신대와 안테나 인장선 | [계단](../src/equipment/flights.mjs) · [출구](../src/equipment/exit.mjs) · [지붕](../src/equipment/portico.mjs) · [교신소](../src/equipment/relay-bench.mjs) |
| 터널과 선로 | 배전함 문의 안과 밖, 배관의 행거와 이음관, 자갈 접촉과 침목, 철도 신호 | [배전반](../src/equipment/switchboard.mjs) · [현수 설비](../src/equipment/suspension.mjs) · [도상](../src/scene/roadbed-contact.mjs) · [신호](../src/equipment/stop-signal.mjs) |
| 열차 | 연결기·대차·전조등과 와이퍼, 문 안쪽, 조종실과 객실 연결 | [열차 전면](../src/equipment/locomotive.mjs) · [대차](../src/equipment/wheelset.mjs) · [운전석](../src/equipment/driver.mjs) · [객실](../src/equipment/passenger.mjs) |
| 강 건너와 교량 | 창틀과 벽의 깊이 차, 지붕, 교량 이음, 정체 차량, 좌초한 선박, 선착장, 식생 | [주거동](../src/scene/housing.mjs) · [교량](../src/scene/bridge-fittings.mjs) · [차량](../src/scene/vehicle-parts.mjs) · [선박](../src/scene/ferry-fittings.mjs) · [강안](../src/scene/skyline-dock.mjs) |

기존 실내외 크기와 플레이 경로가 기준이다. 디테일의 두께나 기구의 치수는 장면에 맞춘 추정치다. 회전축과 잠금쇠를 묘사한 장식용 설비도 있다. 실제로 조작할 수 있는 물건은 이야기와 항해에서 지정한다. 일부 구조물의 간접광과 충돌에는 간소화된 형상을 유지한다. 기존 붕괴면, 광원, 배경과 이야기 진행은 이어 쓴다.

### 형상과 비용

- [단면과 조립](../src/equipment/foundry.mjs)으로 개구부, 접힌 모서리, 원통 단면, 호스와 고정구를 만든다. [재질](../src/equipment/finish.glsl)에서 표면 종류와 방향에 맞춰 금속, 도장, 고무와 나뭇결을 다룬다. 평평한 글과 눈금은 인쇄로 남긴다. [접촉광](equipment-light.mjs)은 조립한 상태로 미리 계산한다.
- [거리별 모형](../src/equipment/parts.mjs)은 투영 크기와 렌즈, 반사·손전등 용도에 따라 달라진다. 네 번째 단계에서는 화면보다 작은 일부 인쇄를 생략한다. [안테나 보정](craft/rigging.mjs)은 가느다란 선의 연결을 지킨다. 역사 설비의 [묶음 그리기](../src/equipment/station-batch.mjs)는 지원하는 장치에서 사용한다.
- [연결 검사](craft/cable-index.mjs)는 양 끝 사이의 굴곡과 단면을 따라가며 난간·관·와이어를 검사한다. 사슬은 가까운 단계에서는 고리 방향을 번갈아 두고, 마지막 단계에서는 같은 줄 안에서 이어지는 외곽선을 남긴다. 다른 줄은 섞지 않는다. [윤곽 검사](craft/outline.mjs)는 조명을 빼고 각 물체를 9개 방향에서 256×256 크기로 평행 투영한다. 근접 모형의 점유 픽셀 중 축소 모형의 가장 가까운 픽셀이 가로 또는 세로로 두 칸을 넘는 비율을 구한다. 방향별 픽셀 수를 한 물체 안에서 합산한 뒤 항목별 비율을 동일한 가중치로 평균 낸다. 가려진 내부와 재질·조명은 [회전 도감](../review/craft/parts.html)과 게임 사진을 따로 확인한다.
- [해솔호의 고정 시점](../src/equipment/seated.mjs)은 조종대와 선체 일부의 보이지 않는 면을 [미리 판정](craft/helm.mjs)해 두 번째 인덱스로 그린다. 같은 눈 위치에서 바라보는 방향은 자유롭다. 시점이 바뀌거나 반사와 그림자를 그릴 때는 원래 인덱스를 사용한다. [멀리 보이는 강나루](../src/equipment/distance.mjs)는 작은 설비를 묶어 그린다. 거리 단계가 바뀌는 문턱은 접근할 때와 멀어질 때를 다르게 두어 경계 부근에서 왕복해도 떨림이 덜하다.
- [강변과 교량](../src/scene/visible-range.mjs)은 불투명한 정지 물체를 구역에 따라 재정렬한다. 관찰자와 수면에 각각 필요한 범위를 구한다. 모든 삼각형의 세 꼭짓점을 포함하는 경계 상자를 쓰므로 긴 가로대가 이웃 구역을 지나도 끝이 보인다. [노을 그림자](../src/scene/crossing-sun.mjs)는 낮은 태양 각도로 한 번 계산한다. 해질 때 쓰는 2560×1536 단일 채널 16비트 자료는 약 7.5MiB가 추가된다.
- 도감은 게임의 정점·인덱스를 가져와 별도의 작업등 아래 보여 준다. 재질, 회색 모형, 접촉 그늘과 와이어프레임으로 확인한다. 실제 조명과 설치 자세는 각 구역의 게임 사진에서 확인한다. 도감 검사에서는 모든 단계의 버퍼 해시를 [형상 검사](craft/mesh-check.mjs) 결과와 맞추고, 화면 채움과 잘림을 검사한다.
- [배치 검사](craft/installed.mjs)는 게임에 등록된 물체의 정점 속성, 삼각형 인덱스와 배치 행렬을 읽는다. 위치와 회전, 크기가 모두 같은 **동일 항목**의 중복 등록을 판별한다. 역과 배의 시점에서 따로 그리는 강변 무전기는 실제 한 대로 센다. 한 조립체를 이루는 부품과 이야기 단계에 따라 바뀌는 물체는 따로 잡힌다. 서로 다른 모델끼리의 모든 교차를 판정하는 검사는 아니다.
- [장면 준비](../src/engine/assembly-queue.mjs)는 여유가 있는 데스크톱에서 소품, 건너편 시가지, 교량과 강안, 바닥 접촉광과 잔해를 나눠 처리한다. 실행 파일에 든 코드와 데이터를 사용한다. 터치 환경이거나 메모리·스레드 수가 적거나 병렬 실행에 실패한 구역은 같은 계산을 기본 스레드에서 수행한다. 원본 정밀도로 접촉광을 계산한 뒤 그래픽 장치로 넘기는 시점에 맞춰 배열을 변환한다. [검사](craft/installed.mjs)에서 브라우저의 Worker를 끄고 다시 시작해 146개 모형의 네 거리 단계, 배치 행렬, 바닥과 잔해 지도, 11개 게임 화면의 해시가 같은지 대조한다.
- [장면 초기화](../src/engine/study.mjs) 중에 조종석, 승하선용 사다리와 촬영 대상 감지에 쓰는 재질을 먼저 그린다. 화면에 보이는 첫 장면은 유지한다. 터널과 열차 외피의 불투명 면, 완전히 닫힌 방재 셔터는 가려진 픽셀의 조명 계산을 아낀다. 반사에서는 수면 아래로 내려간 부분을 자르고, 열리는 셔터에는 천장 위쪽을 가리는 처리를 유지한다. [같은 장면 대조](craft/parity.mjs)의 `shutters`는 셔터 세 구도 × 열림 열 단계 × 손전등 두 상태를 확인한다.
- [기둥과 계단 벽](../src/engine/sections.mjs)의 `behindPier`와 `behindReturn`은 물체를 둘러싼 상자를 벽에 투영한다. 상자가 벽 너머에 있고 그 투영이 불투명한 면 안에 모두 들어온 경우만 생략한다. 부서진 자리와 수면 아래의 반사 시점에는 이 가림을 적용하지 않는다. [불투명 표면](../src/shaders/station.frag.glsl)의 `DIRECT_SOLID`는 주 화면에서 픽셀을 도려낼 이유가 없는 면에만 쓴다. 점자블록의 파손부와 뚫린 면, 물과 반사에는 잘라내기 처리가 남아 있다.
- [역사에 설치한 설비](../src/equipment/finish.glsl)를 한 번에 그릴 때는 각 물건의 위치와 변환표 번호를 전달한다. 재질이 물건의 축을 참조할 때만 `fittingBasis`로 표에서 세 방향을 읽는다. [강나루의 고정 설비](craft/wharf-light.mjs)는 전등 두 개가 각 정점에서 얼마나 가려지는지 미리 구한다. `PIER_LIT`에서 이 값을 사용해 표면의 방향, 관찰 위치, 조명 상태에 따른 밝기를 구한다. 배처럼 움직이는 물체의 차폐는 실행 중 계산한다.
- [묶음 그리기 비교](craft/parity.mjs)는 `node tools/craft/parity.mjs index.html index.html .work/craft/unbatched inside 1280 native --individual`로 재현한다. 이 PC에서 `WEBGL_multi_draw`를 끈 창과 켠 창을 1280×720으로 맞춰 실내 239개 구도를 비교했다. 181개는 일치했고 한 구도에서 RGB 세 채널 절대 차이의 평균이 20을 넘은 픽셀은 최대 1개였다. 병렬 로딩의 비교는 별도다. 처음 검사에서는 강나루 두 화면의 해시가 달랐고 재검사에서 11개가 일치했다. 같은 설정의 두 실행을 따로 대조해도 강나루 일부 픽셀의 채널 값이 255단계 중 1만큼 다른 경우가 있었다. 위치·형태와 그리기 순서는 같았다. [반복 검사](craft/repeat.mjs)는 강나루 진입 경로를 병렬 두 번, 기본 스레드 두 번 돌린다. 첫 실행의 화면 5장을 각각 나머지 세 번과 대조한다. 결과는 [비교 원자료](../review/craft/evidence/replay.json.gz)에 별도로 둔다. 기존의 11개 화면은 한 채널만 달라도 불일치로 처리한다.
- [정점 저장](../src/equipment/packing.mjs) 전후 수치는 도감 전체의 공유 정점 속성 바이트다. 인덱스, 텍스처, 별도 광원 자료, 실행 중 복사본과 다른 장면은 제외한다. 프로세스의 메모리 변화는 이 수치로 알 수 없다.
- [역사 메시](craft/station-stream.mjs)는 화면에 나오지 않는 빛 계산용 면을 분리하고 같은 정점을 공유한다. 읽을 때 원래 면의 모서리 값이 보존되는지 빌드 중 확인한다. [역사](../src/engine/station-faces.mjs)와 [강변](../src/scene/waterfront-faces.mjs)은 카메라가 들어갈 수 있는 범위에 맞춰 보이지 않는 면을 덜어낸다.

## 두 가지 화면 문제의 판정

**침수 터널** — 반사 카메라는 수면 아래에 있다. [구역 가시성](../src/engine/sections.mjs)에서 일반 카메라를 기준으로 터널을 제외하면 반사에 밝은 바깥이 들어온다. 반사 시점에서 필요한 천장과 벽을 살린다. [검사](craft/flood.mjs)는 같은 손전등으로 길이 방향 85개 지점, 횡방향 3곳, 높이 2개, 배율 4개의 2,040조합을 각 버전에서 촬영한다. 850 × 476 화면의 아래 47.2% 가운데 폭 62%를 읽는다. RGB가 각각 236, 236, 232를 넘는 픽셀이 1.5%를 초과하면 수면만 숨기고 다시 그린다. 사라진 밝은 픽셀이 원래 검사 영역의 1.5%를 넘는 경우만 수면 문제로 센다. 흰 배전함 자체의 반사광을 구분하는 절차다. 이 검사는 지정한 범위보다 작은 반짝임도 전부 없음을 보장하지 않는다.

**아파트** — [외벽과 창](../src/scene/housing.mjs)에 깊이를 주고 작은 반복 무늬는 축소 필터를 쓴다. [원경의 지난 프레임](../src/engine/river-history.mjs)은 카메라 움직임을 보정한 뒤 제한해 사용한다. 배율 전환, 큰 이동이나 정지에서 [전환 검사](craft/tracking.mjs)를 한다. [밝기 검사](craft/stability.mjs)는 1280 × 720에서 시간을 고정한 뒤 같은 방향으로 회당 4mm 또는 22mm씩 옆으로 40번 움직인다. 색 변환 후의 같은 픽셀에서 밝기 차가 255 중 12 이상인 비율을 집계한다. 요약값은 `blocks` 구도의 고정 영역에서 계산한다. 물에 비친 형상은 별도로 측정한다. 실제 경계의 이동도 포함되는 지표이므로 비교 영상과 함께 본다.

[창문 이동 비교](../review/craft/index.html#windows)에서는 위 22㎜ 검사와 동일한 픽셀을 본다. 1280×720 원본에서 왼쪽 위 기준 (38, 165)부터 826×229를 잘라 시작점과 40회 이동을 합친 41장을 양쪽에 각각 무손실 PNG로 저장한다. 8비트 색상에서 밝기는 `(54R + 183G + 19B + 128) >> 8`로 계산한다. 연속 세 장에서 가운데 한 장이 앞뒤보다 각각 12단계 이상 밝거나, 반대로 두 장보다 각각 12단계 이상 어두운 경우도 따로 센다. 분모는 39묶음 × 826 × 229픽셀이다. 가는 물체를 지날 때도 이런 변화가 생길 수 있다. 영상 압축은 여기 반영되지 않는다. [원본 검증](craft/window-walk.mjs)에서 PNG의 색상값으로 모든 프레임의 측정값을 다시 계산한다. **깜박임 위치 표시**를 켜면 이 계산에서 찾은 픽셀을 가운데 장의 원래 좌표에 주황색으로 덧그린다. 밝기 변화를 앞뒤로 비교할 수 없는 첫 장과 마지막 장에는 표시가 없다. 표시를 끄면 원래 화면과 바로 전 장에 대한 변화율로 돌아간다. 검증 시 `--decode`로 두 PNG의 전체 좌표를 대조한다.

## 결과와 실행본을 확인하기

기존 결과의 [원자료](../review/craft/evidence/)는 gzip으로 압축한 JSON이다. [결과 요약](../review/craft/results.json), [사진 위치](../review/craft/plates.json), [영상 정보](../review/craft/film.json)와 [해시 목록](../review/craft/SHA256SUMS.txt)을 함께 읽는다. 수치 재계산에는 중간 작업 폴더가 필요 없다. 프로젝트 루트에서 아래 명령을 사용한다. 영상 전체를 복호화해 보려면 FFmpeg와 ffprobe를 설치하고 첫 명령에 `-- --decode`를 붙인다.

```powershell
npm.cmd run check:evidence
npm.cmd run check:report
```

[수치 검증](craft/verify.mjs)은 두 게임, 배포 압축본, 파일에 담긴 HTML, EXE 내부의 HTML, 영상의 두 카메라 경로, 도감, 사진과 측정 원자료를 대조한다. [화면 검사](craft/check-ui.mjs)는 로컬 Chrome에서 네트워크를 끄고 사진 전환, 확대, 영상, 표, 작은 화면의 조작을 확인한다. 터치 검사는 브라우저에서 입력과 뷰포트를 에뮬레이션한다. 실제 휴대전화 성능은 별도 측정이 필요하다.

### Windows에서 다시 만들기

64비트 Node.js, npm, Visual Studio의 C++ x64 빌드 도구와 Windows SDK, Microsoft Edge WebView2 런타임, Chrome, tar, FFmpeg와 ffprobe를 사용한다. 처음 의존성과 WebView2 SDK를 받을 때는 네트워크 연결이 필요하다. 전체 절차는 게임과 비교 자료를 다시 쓰므로 복사본에서 실행한다. 배포된 [0.7.0](../review/craft/0.7.0.zip)은 비교 기준으로 보존한다. 빛을 받는 구조나 광원 계산 코드를 바꿔서 `assets/bake.json`의 모델 해시가 달라졌다면 `npm.cmd run bake`를 먼저 실행한다.

```powershell
npm.cmd ci
npm.cmd run build:win
npm.cmd run package:win
npm.cmd run bench:craft
npm.cmd run bench:views
npm.cmd run bench:craft -- 'walk,eco' --again
npm.cmd run collect:craft
npm.cmd run build:parts
npm.cmd run check:parts
npm.cmd run shots:craft
npm.cmd run record:craft
$env:CM_RECHECK='walk,eco'
npm.cmd run report:craft
Remove-Item -LiteralPath Env:CM_RECHECK
npm.cmd run check:evidence -- --decode
npm.cmd run check:report
```

두 성능 검사는 순서대로 실행한다. 영상 녹화나 다른 게임과 동시에 돌리면 비교가 흔들린다. 이 보고서의 장치 검사는 RTX 5080과 AMD Radeon 내장 그래픽을 구분하도록 작성했다. 다른 PC에서의 탐색용 검사는 `npm.cmd run bench:win`, `npm.cmd run bench:river`로 할 수 있다. 새 측정에서는 장치와 새로 만든 파일의 해시를 기록한다.

- [실행 파일의 측정](craft/bench-exe.mjs)은 이전 → 현재 → 현재 → 이전 순으로 프로세스를 새로 시작한다. 기존 EXE와 새 ZIP에서 풀어 낸 EXE를 쓴다. 별도 시험 프로필을 사용하며, 화면에 보이지 않는 측정 창에서 문서의 가시 상태와 그래픽 장치, 렌더링 크기, 코스 완주와 오류를 확인한다. 화면 출력에 동기화된 프레임 콜백 간격으로 계산한다. 일반 창, 전체 화면, 다른 주사율에서는 달라질 수 있다.
- [프레임 통계](../src/engine/frame-stats.mjs)는 같은 버전의 두 번을 합쳐 구한다. 평균 FPS는 프레임 수를 시간 합으로 나눈 값이다. 1% 하위 FPS는 느린 순서로 1%를 올림해 뽑은 뒤 해당 프레임 수를 그 시간 합으로 나눈 값이다. 중간에 긴 프레임이 들어와도 결과에 남긴다. 각 회차의 최대 시간과 시작 시간은 따로 확인한다.
- 처음 지하 주행을 잴 때 두 버전과 두 장치에서 긴 멈춤이 관측됐다. 장치별로 같은 조건에서 네 번 더 실행한 [추가 결과](../review/craft/index.html#runs)를 기본값과 분리한다. `--again`으로 새로 기록한 경로만 `CM_RECHECK`에 쉼표로 구분해 지정한다. 재측정 없이 보고서를 갱신할 때는 환경 변수와 `--again` 명령을 생략한다. 프로그램 해시와 렌더링 설정이 기본값과 같고 시간이 겹치지 않는지 원자료로 확인한다.
- [회차별 메모리](../review/craft/index.html#runs)는 [호스트](../windows/host.cpp)의 `GetProcessMemoryInfo` 표본을 사용한다. 게임과 WebView2의 `PrivateUsage` 합, `WorkingSetSize` 합을 별도로 저장한다. 시작 때 한 번, 그 뒤 약 7초 간격으로 기록한다. 주행 종료 시점에서 주행 시간을 뺀 때보다 늦고 종료 시점까지인 표본의 중앙값을 표시한다. 작업 집합 합계에 공유 페이지가 중복될 수 있고 두 열을 합칠 수 없다. 표본 사이의 최대 사용량과 그래픽 메모리 사용량은 여기서 알 수 없다.
- [45개 시점의 비용](craft/compare-time.mjs)은 Chrome 프로세스를 한 번에 하나만 띄워 같은 순서로 시점을 그린다. 각 구도에서 시선을 미세하게 회전·이동하거나 배를 움직이면서 여러 장을 그린다. 시점마다 첫 묶음을 버리고, 각 버전 두 회의 반복 측정에서 중앙값을 구해 합친다. GPU 완료를 기다리는 시간이 들어간 정해진 구도들의 비용이다. 실제 이동 속도, 프레임 제한, 소리와 게임 로직이 들어간 EXE 성능은 위 코스에서 확인한다. [장면별 표](../review/craft/index.html#byScene)는 두 그래픽 장치를 전환할 수 있다. 시간이 늘어난 순서대로 정렬하면 새로 생긴 부담도 볼 수 있다. 표의 그리기 횟수와 삼각형 수는 마지막으로 잰 프레임 두 개의 평균이며 반사와 그림자도 포함한다.
- [기능 검사](craft/collect.mjs)는 `unit shapes scene packaged browser tunnel skyline light`를 차례로 처리한다. 단계를 골라 다시 실행할 수도 있다. 예를 들어 `node tools/craft/collect.mjs tunnel skyline`은 두 버전의 터널과 아파트 이동 검사를 반복한다. [출구 진입](craft/entry.mjs), [출항](craft/cast-off.mjs), [승선과 접안](craft/voyage-entry.mjs), [보행 비용 분해](craft/walk-cost.mjs)는 개발 중 원인을 찾기 위한 별도 도구다.
- [촬영](craft/gallery.mjs)과 [영상 경로](craft/tour.mjs)는 같은 시각·렌즈·위치를 양쪽에 적용한다. 비교 영상은 초당 30장으로 출력한다. 화면 전환과 음향은 편집 과정에서 맞춘다. 이 출력 속도는 게임 속도를 의미하지 않는다.
