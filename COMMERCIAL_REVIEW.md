# 청명역 · 두 번의 불빛 — 상업 이용 점검

2026년 12월 21일 · 0.11.0 · 브라우저판 및 Windows x64 배포 ZIP 기준

**확인한 외부 자료 중 게임의 유료 배포를 금지하는 조건은 발견하지 못했다.** 기존 프로젝트를 이용할 권리가 있고 아래 고지를 유지한다는 전제다. 게임 이름의 상표 조사와 출시국별 절차는 남아 있다. 이 기록은 배포 파일과 출처를 대조한 결과이며, 상표 등록 가능성이나 제3자 권리에 대한 법률 의견은 제공하지 않는다.

## 이번 버전에서 확인한 내용

| 대상 | 근거와 처리 |
| --- | --- |
| 외벽, 타일, 철근 등 표면 24개 | 제작 기록이 가리키는 [Poly Haven 원본 10세트](THIRD_PARTY.md#표면-자료)는 [CC0](https://polyhaven.com/license)다. 원 프로젝트에서 쓰던 변환본의 SHA-256 목록과 게임에 들어간 파일 24개를 대조했다. 웹사이트의 미리보기, 로고, 글과 API 사용권은 별개다. |
| 한도윤의 머리와 목 | [MakeHuman 라이선스 C항](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md)에 해당하는 기본 메시 1개와 형상 타깃 2개의 CC0 헤더를 확인했다. [해당 자료의 이용 조건](tools/face/ref/LICENSE.ASSETS.md)을 보관한다. MakeHuman 프로그램은 배포물에 없다. |
| 얼굴, 복장, 동작 | [제작 기록](tools/face/SOURCES.md)에 따르면 가상 성인 이미지에서 피부색과 특징을 옮겨 UV에 구웠다. 시선·호흡과 전신 동작은 런타임 계산이다. [원본 대조 목록](assets/doyun.source.json)에 작업 이미지 3장, 원본 GLB와 실행용 모델의 해시가 있다. 원본 4개는 제작 PC에 보관한다. |
| 코드, 소리, 장면 | 제작자의 해무 수영장과 제7 양수장에서 이동·빛·반사·소리 합성 코드 일부를 가져왔다. 이 원본들에 대한 소유권 또는 이용 허락을 전제로 한다. 외부 녹음 파일은 이번 배포본에서 찾지 못했다. 게임은 Web Audio로 소리를 합성한다. |
| Three.js와 Earcut | [Three.js r187의 MIT](https://github.com/mrdoob/three.js/blob/r187/LICENSE)와 [Earcut 3.0.2의 ISC](https://github.com/mapbox/earcut/blob/v3.0.2/LICENSE) 고지를 HTML 끝과 Windows 고지에 포함했다. 이전 빌드에서 누락된 [Earcut 고지](licenses/earcut.txt)를 보완했다. |
| Windows 로더 | [WebView2 SDK 1.0.4402.50](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.4402.50)의 정적 로더를 쓴다. 해당 패키지의 `LICENSE.txt`와 `NOTICE.txt`를 EXE 리소스 103과 ZIP의 `NOTICES.txt`에 담았다. Microsoft의 후원을 암시하지 않는다. 설치된 WebView2 Runtime을 사용한다. |
| 글꼴과 개발 도구 | [Microsoft 글꼴 안내](https://learn.microsoft.com/en-us/typography/fonts/font-faq)에 따라 로컬 시스템 글꼴로 표시하고 폰트 파일은 묶지 않았다. [Visual Studio Community](https://visualstudio.microsoft.com/vs/community/)는 개인이 유료 앱을 만들 수 있다. 회사 명의라면 조직별 사용 조건을 별도로 확인한다. FFmpeg, PresentMon, esbuild, Playwright, MeshoptSimplifier는 제작·측정용이다. |

## 국내 상표 예비 검색

2026년 12월 21일 [KIPRIS 국내 상표 검색](https://www.kipris.or.kr/khome/search/searchResult.do)에서 확인했다. 일반 검색어와 명칭·분류를 조합한 상세검색을 구분했다. 분류는 [WIPO 9류의 다운로드용 게임 소프트웨어](https://nclpub.wipo.int/enfr/pdf-download.pdf?classNumber=9&dateInForce=20260101&lang=en&tab=&viewMode=flat#page=7)와 [41류의 온라인 게임 제공 서비스](https://nclpub.wipo.int/enfr/pdf-download.pdf?classNumber=41&dateInForce=20260101&lang=en&viewMode=flat#page=3)를 기준으로 골랐다.

| 입력 또는 화면에 표시된 검색식 | 결과 |
| --- | --- |
| `청명역` / `두번의불빛` / `두*번의*불빛` / `Cheongmyeong*Station` | 각 0건. 공백을 입력하면 KIPRIS가 `*`로 변환했다. |
| `Cheongmyeong` | 자유검색 33건. 자유검색에는 상표명칭 외의 항목도 포함된다. |
| `TN=[?청명?+?Cheongmyeong?]*TC=[09+41]` | 명칭과 분류로 좁히면 4건. 아래 표에 조회 시점의 표시 상태를 정리했다. |

| 표시 명칭 | 상태 | 지정 범위 및 식별 번호 |
| --- | --- | --- |
| 청명 | 등록 · 41류 | 등록번호 `4103848600000`. 공연 기획, 사진 촬영, 출판 등 18항목. |
| 청명학원, 영문 병기 | 등록 · 41류 | 등록번호 `4102933990000`. 교습과 학교 교육 등 25항목. |
| 청명학원 | 등록 · 41류 | 등록번호 `4102934000000`. 학원 운영과 교육 등 25항목. |
| 청명 청아하고 맑은 소리 | 포기 · 목록에 09 표시 | 상태와 명칭을 확인했다. |

위 세 등록 상세 화면의 지정서비스에서 게임 소프트웨어와 게임 제공업은 명시적으로 찾지 못했다. 표장과 서비스의 법적 유사 여부를 판단하지 않았다. 공통 어근이 있는 만큼 도안·소리·외국어 변형과 관련 상품, 해외 권리, 미등록 선사용 등을 별도로 확인한다. 검색 결과는 갱신될 수 있으므로 출시 직전 [상표 검색 도움말](https://kipris.or.kr/khome/board/help/searchByRights.do?tab=trademark)에 따라 명칭과 등록번호로 다시 확인한다.

## 판매 전 확인할 세 가지

1. **이름과 표시.** [코레일의 개통 공지](https://info.korail.com/info/selectBbsNttView.do?bbsNo=199&integrDeptCode=&key=911&nttNo=5481&pageIndex=372&searchCnd=all&searchCtgry=&searchKrwd=)에 청명역이 실제로 나온다. 실재 역명과 일치한다는 사실만으로 침해 여부를 판단할 수 없다. 판매 국가의 유사 상표를 최종 확인한 뒤 가상의 역·사건·인물임을 상점에 밝히고 공식 로고와 제휴를 연상시키는 문구를 피한다.
2. **생성형 AI 사용과 권리.** [OpenAI 이용약관](https://openai.com/policies/terms-of-use/)은 법이 허용하는 범위에서 당사자 사이의 출력물 권리를 이용자에게 귀속시킨다. 결과가 고유하거나 제3자 권리 문제가 전혀 없다는 보장은 없다. 제작 계정이 조직용이면 [실제 서비스 계약](https://openai.com/ko-KR/policies/services-agreement/)을 함께 확인한다. [Steam 콘텐츠 설문](https://partner.steamgames.com/doc/gettingstarted/contentsurvey)에는 이용자에게 보이는 사전 생성 자료를 기재한다. 국내에서는 사업 형태와 제공 방식에 따라 [인공지능기본법 제31조](https://www.law.go.kr/LSW/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1031810723)의 적용 여부를 확인한다.
3. **국내 유통.** [게임산업법 제21조](https://www.law.go.kr/LSW/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1025570475)의 등급분류와 [제25조](https://www.law.go.kr/LSW/lsLinkCommonInfo.do?lsJoLnkSeq=1032690261)의 제작·배급업 등록을 확인한다. 판매 플랫폼의 등급 처리 범위, 적용 예외와 시행일을 관할 기관에 확인하고 해당 절차를 마친 뒤 유통한다.

상점 설명과 설문에 사용할 수 있는 문안

> 이 작품의 역과 사건, 인물은 가상의 설정이며 실제 철도 운영기관과 관련이 없습니다. 제작 과정에서 생성형 AI를 사용해 가상 인물의 참고 이미지와 피부 재질의 기초 자료를 만들었습니다. 게임 실행 중에는 콘텐츠를 생성하는 AI 서비스를 사용하지 않습니다.

## 배포와 저장소

- 배포할 때 `NOTICES.txt`와 안내서를 유지한다. HTML을 다시 압축할 때 끝의 라이선스 주석도 보존한다. 새 외부 자료를 추가하면 출처와 조건부터 갱신한다.
- 소스 저장소에는 실행에 필요한 인물 모델과 표면 자료가 들어 있다. 독점 판매를 계획한다면 비공개 저장을 권한다. [GitHub 라이선스 안내](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository)에 따르면 공개 저장소는 다른 계정에서 열람하거나 포크할 수 있다. 이 프로젝트는 자체 코드와 미술 자료에 대한 포괄적인 오픈소스 이용 허락을 부여하지 않는다. 외부 자료의 개별 라이선스는 유지된다.
- 빌드 후 `npm run check:assets`, Windows 패키징 후 `npm run check:release -- --out=review/motion/assets.json`으로 확인한다. 검사기는 HTML의 내장 데이터 35개, 텍스처 해시, 모델 출처, 고지, SDK와 배포 ZIP의 4개 파일을 확인한다. 제작 원본이 없는 소스 복제본에서는 로컬 원본 확인 개수가 0개로 출력된다. 해시 일치는 파일의 동일성을 확인하는 수단이며 권리 허락은 위 출처로 별도 판단한다.
