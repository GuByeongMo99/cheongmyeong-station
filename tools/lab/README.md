# 청명역 그래픽 실험 도구

## 결과 보기

[장면별 기록](../../review/lab/index.html)과 [실시간 비교](../../review/lab/bench.html)는 서버 없이 열린다. 실시간 비교 탭에서는 A와 B가 차례로 실행된다. 같은 장면을 두 탭에서 동시에 실행하면 GPU를 서로 점유한다. 측정 시 한 탭만 활성화한다.

- `bench.html?test=shadow&scene=hold&display=high&pairs=6&start=1`은 1080p에서 정지한 터널의 손전등 그림자만 바꾼다.
- `bench.html?test=isolated&scene=platform&display=eco&pairs=12&start=1`은 두 조건에서 묶음 그리기를 끄고 소품의 정밀도 선택을 비교한다.
- `bench.html?suite=tactics&pairs=12&display=high&start=1`은 기법별 비교와 같은 장면의 대조군까지 14건을 측정한다.
- `bench.html?suite=quick&pace=0`은 갱신 간격을 생략하고 기본 비교를 준비한다.
- `bench.html?near=1&display=eco&start=1`은 출시 설정과 가까운 장비만 보호하는 시험 조건을 비교한다. 보고서의 추가 실험에서 B와 C에 해당한다.
- `bench.html?refined=1&start=1&display=eco&pairs=12`는 540p 배급대에서 출시 설정과 표면 정보를 남긴 중간 단계를 비교한다. 실시간 탭의 A와 B가 보고서에서는 각각 B와 D에 해당한다.
- 직접 측정한 결과는 원자료 저장으로 내보낸다. 보고서의 이전 기록을 덮어쓰지 않는다. 내보낸 파일은 `node tools/lab/receipt.mjs "파일경로.json"`으로 재검산한다.

## 개발 환경과 명령

Node.js 22와 프로젝트의 고정 의존성, 데스크톱 Chrome을 사용한다. 이 프로젝트의 장치 선택은 Windows와 ANGLE D3D11용이다. 보고서의 무손실 화면을 다시 생성하고 픽셀까지 재검사하는 명령에는 libwebp를 지원하는 FFmpeg가 필요하다. 이미 만들어 둔 결과를 열 때는 설치 과정이 없다.

프로젝트 루트의 PowerShell에서 실행한다.

```powershell
npm.cmd run lab:build
npm.cmd run lab:quick
npm.cmd run lab:quick -- low eco "control/platform,isolated/platform"
npm.cmd run lab:verify
npm.cmd run lab:verify -- --decode
npm.cmd run lab:ui
```

- `lab:build`는 현재 소스로 게임을 메모리에서 다시 빌드하고 기존 `index.html`과 바이트 단위로 비교한다. 다르면 중단한다. 두 파일이 일치할 때만 별도 실험판을 만든다. 원래 게임과 실행 파일을 쓰지 않는다.
- `lab:quick`은 매 실행마다 `.work/lab/quick-시각`을 만든다. 기본값은 일반 그래픽 장치, 고화질 1080p, 6쌍이다. 인수는 그래픽 장치, 해상도 키, 조건 묶음 순서다. 계측 결과의 GPU 이름으로 실제 장치 선택을 확인한다.
- `lab:verify`는 원자료에서 수치를 다시 계산하고 증거 파일과 문서의 해시를 확인한다. 원본 게임과 실험판의 화소 일치 여부는 별도 결과로 출력한다. `--decode`는 모든 WebP를 다시 풀어 RGBA 해시와 이미지 차이, 원경의 밝기 반전 횟수까지 다시 계산한다.
- `lab:ui`는 외부 접속을 막은 독립 Chrome으로 화면 크기, 결과 선택, 확대, 차이, 중지, JSON 내보내기와 실제 프레임 간격 기록을 검사한다.

### 전체 실험을 다시 수행할 때

```powershell
npm.cmd run lab:study -- trial01 high,midFast,eco,midLow
```

별도 실행 이름을 준다. 선택할 수 있는 묶음은 `high`, `eco`, `midFast`, `midLow`다. 네 묶음은 이 PC의 RTX 5080과 AMD Radeon에 맞춰져 있다. 다른 장치에서는 `lab:quick`부터 쓰고 전체 실험에서는 장치 검증과 프로필 정의를 대상 장치에 맞춘다. 하나의 GPU에서 다른 벤치마크를 동시에 돌리지 않는다. 중단된 원자료를 완전한 기록처럼 합치지 않는다.

승인한 증거를 바꾸려는 경우에만 전체 재수집을 한다. 아래 과정은 사진과 보고서를 쓴다. 기존 기록을 보관한 뒤 `.work/lab`이 없는 별도 작업 사본에서 빌드와 전체 실험을 먼저 마친다. 선택한 설정은 이전 원자료에서 가져온다. 아래 첫 명령은 원래 설정이 이미 있는 경우 덮어쓰지 않는다.

```powershell
node -e "const fs=require('node:fs'),e=JSON.parse(fs.readFileSync('review/lab/evidence.json','utf8'));fs.writeFileSync('.work/lab/selected.json',JSON.stringify(e.focus.options),{flag:'wx'})"
npm.cmd run lab:gallery -- trial01
node tools/lab/parity.mjs parity fast high
node tools/lab/parity.mjs parity low eco
node tools/lab/recheck.mjs trial01 low eco 3
node tools/lab/scan-focus.mjs fast eco camp
node tools/lab/focus-study.mjs selected low eco camp,walk,platform 2
node tools/lab/focus-pictures.mjs trial01 selected low eco
node tools/lab/refine-scan.mjs trim basic
node tools/lab/refine-scan.mjs lock lock
node tools/lab/refine-scan.mjs ao ao
node tools/lab/refine-scan.mjs enhanced enhanced
node tools/lab/refine-study.mjs fitted low enhanced 21
node tools/lab/refine-gallery.mjs trial01 fitted-low
node tools/lab/repeat-cost.mjs cycles
npm.cmd run lab:report -- trial01
npm.cmd run lab:verify -- --decode
```

- C의 설정 `.work/lab/selected.json`은 보관한 결과의 `focus.options`이고, 측정 후 `.work/lab/selected-low-eco.json`이 생긴다. 같은 경로에 결과가 있으면 측정을 중단한다.
- D는 [refine-spec.mjs](refine-spec.mjs)에 대상 13종, 오차 설정 2.4mm, 거리 4.75m, 표면 가중치 128을 고정했다. 네 차례의 예비 비교에서 21, 24, 30, 32개 설정을 측정했다. 선택한 설정은 `enhanced`의 0부터 시작하는 인덱스 21이다. 새 후보와 비교할 때는 해당 설정과 표시 문구도 함께 갱신한다.
- 네 조건 실험은 새 `.work/lab/fitted-low`에 기록한다. 이 실험의 `points`에서 `camp`는 배급대 기준 경로, `cabin`은 반대편, `stair`는 낮은 시점, `panel`은 손전등을 끈 원경, `track`은 책상 근접이다. 검증용으로만 카메라 슬롯을 재사용한다. 실제 게임의 위치는 바뀌지 않는다.
- 직접 측정한 탭의 결과를 넣을 경우 `lab:report` 전에 같은 빌드의 대표 비교 5건, 기법별 비교 14건, 중간 단계 비교 1건을 차례로 실행한다. 앞의 두 실험은 1080p 고화질, 세 번째는 540p 성능 모드다. 각각 12쌍과 첫 장면의 화면 갱신 측정을 선택한다. 저장한 세 JSON을 각각 `.work/lab/visible.json`, `.work/lab/visible-methods.json`, `.work/lab/visible-refined.json`에 둔다. 장치, 해상도, 순서와 프레임 간격을 확인한다.
- [개발 노트](../OPTIMIZATION.md)의 수치와 해석은 2026년 12월 21일의 기록이다. 독립 실험을 새로 발표하면 자동 계산된 표와 새 원자료를 바탕으로 본문도 갱신한다.

`parity.mjs`는 채널 차이가 1단계를 넘는 픽셀이 하나라도 있으면 원자료를 저장한 뒤 실패를 반환한다. 실패한 경우 원인을 조사하고 원본끼리의 차이도 확인한다. 기록 검증의 통과와 원본 화소 일치 검사의 통과는 구분한다.

## 다음 프로젝트로 옮기기

- [protocol.mjs](protocol.mjs)는 엔진에 의존하지 않는다. `order`는 쌍 순서, `summarize`는 중앙값과 순서별 효과, `intervalStats`는 프레임 간격, `difference`는 동일 크기 RGBA의 차이를 계산한다.
- [design.mjs](design.mjs)에 스위치, 비교 조건, 사전에 고정한 장면과 해상도를 정의한다. [motion.mjs](motion.mjs)의 시뮬레이션 경로와 [runner.mjs](runner.mjs)의 장면 초기화 및 그리기 부분은 새 엔진에 맞게 교체한다.
- [build.mjs](build.mjs)는 청명역 전용이다. 소스 패치의 대상 문자열이 사라지거나 중복되면 실패한다. 새 프로젝트에서는 기능을 구현하는 시점에 명시적인 실험 스위치를 두는 편이 유지보수에 유리하다.
- [analysis.mjs](analysis.mjs)는 기기, 작업량, 해상도, 실행 순서와 증거의 완결성을 확인한다. 같은 측정 절차로 얻은 값만 묶는다. 기기별 대조군의 변동 범위를 바탕으로 판정한다.
- [harness.mjs](harness.mjs)는 배포된 실험 탭에서 제어용 화면을 제외하고 측정 당시의 HTML을 바이트 단위로 복원한다. 렌더러, 시간 측정 코드, 자산의 해시는 [manifest.json](../../review/lab/manifest.json)에 있다.
- [실험 기록 양식](experiment.md)을 복사하고, 개선 전에 언제 채택하고 언제 원복할지 적는다. [개발 노트](../OPTIMIZATION.md)에 청명역에서 얻은 수치와 선택 이유가 있다.
