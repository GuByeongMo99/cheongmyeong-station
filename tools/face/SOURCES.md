# 청명역 인물 01 제작 자료

## 좌표와 원본

2026년 12월 얼굴 시제품용으로 만든 가상의 성인 남성이다. 최초 인상과 의상은 프로젝트의 `concept/cheongmyeong-male-human-cyborg.png` 왼쪽 인물을 따른다. 아래 세 이미지는 imagegen으로 만든 가상 자료다. 실존 인물을 측정한 데이터는 없다. 정면과 옆면에서 공통 랜드마크를 수작업으로 지정해 맞췄다. 1 좌표 단위를 0.216 mm로 환산한 값과 보이지 않는 뒷머리, 귀의 깊이, 작업복 치수는 추정치다.

- [MakeHuman Community 라이선스 제 C항](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md)에 명시된 CC0 1.0 배포 그래픽 데이터만 사용한다. [CC0 전문 사본](ref/LICENSE.ASSETS.md)과 각 파일의 원본 헤더를 보존했다.
- [인체 기본 메시 hm08](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj)에서 머리와 목을 추출했다. [기본 형상 1](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/targets/macrodetails/asian-male-young.target)과 [기본 형상 2](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/targets/macrodetails/caucasian-male-young.target)는 초기 비율을 정하는 데 쓰였다. 얼굴 등록, 표정, 각막 모델, 모발, 옷, 셰이더는 이 프로젝트의 코드로 구성한다.
- 피부 자료는 제작 도구에서만 쓰고, 결과물에는 등록된 표면을 UV에 구운 재질을 포함한다. 눈의 원본 픽셀은 홍채로 사용하지 않았다.

## 보관과 재현

실행용 `assets/doyun.bin`과 [파일별 SHA-256](../../assets/doyun.source.json)을 저장소에 포함한다. 고해상도 참고 이미지와 작업용 GLB는 제작 PC의 별도 보관본이다. 게임을 빌드할 때는 이 원본들이 필요하지 않다. 원본을 재생성했다면 사용 범위, 재질과 모델을 검토하고 목록의 해시를 갱신한다. `npm run check:assets`는 현재 폴더에 존재하는 원본을 대조한다.

## 이미지 생성 지시문 원문

### 정면 · ref/front.png

```text
Use case: identity-preserve. This is a single photogrammetry texture-source exposure of the FICTIONAL KOREAN MALE on the LEFT half of the reference. It must be a single very-high-resolution close professional straight-front face scan reference photograph. One man ONLY, one centered view. No robot, helmet, devices or scene.
Preserve his exact specific identity: masculine Korean face about 34, dark focused narrow eyes, thick straight dark brows with natural asymmetry, defined cheekbones, broad jaw narrowing to a squarish chin, straight Korean nose and natural rounded nose tip with a little width to nose wings, warm lightly weathered tan complexion, slight darker under-eyes, short uneven black mustache, dark 3-5 day stubble with a subtly denser patch on the chin and along his jaw, damp coarse near-black medium-short tousled straight hair. Characterful, experienced and approachable. Keep fine dirt, tiny old sun marks and a few freckles, realistically detailed unretouched cheek pores, hair follicles and irregular stubble. NO heavy clumps of mud, no wounds, no sweat shine and no beauty retouching. His casual damp hair is swept back and sideways off his forehead with wispy hair at the temples, both ears and eyebrows FULLY exposed for registration.
Camera: EXACT, level, centered frontal passport photograph, eye level, NO head turn, NO head tilt, chin level, looking straight into lens. 150mm long lens, orthographic-looking, frontal neutral expression with lips gently resting CLOSED and relaxed open eyes. Ultra-sharp deep focus earlobe to nose. Even diffuse cross-polarized scanner lighting surrounding him in every direction, pure diffuse base color, shadowless, very low directional shading on skin. True natural rich skin color, no grading, no side lighting, no yellow light or gloss. Studio photographic skin detail suitable for PBR texturing.
VERTICAL 4:5. The head occupies most of the picture. Show the entire top of his hair with a thin margin to the top, both ears and the full jaw, his neck down into just the dark gray crew neck of his shirt and top edge of navy work jacket at very bottom. Solid seamless medium gray background. No other people, no letters, guides or labels, no borders or inset views.
```

### 측면 · ref/side.png

```text
Use case: identity-preserve. Create the exact LEFT FACING profile exposure of the SAME fictional adult Korean MALE from the reference. A single precise, true 90 degree side photograph of the head for a photogrammetry scan. Rotate the capture viewpoint from frontal to full PROFILE, looking toward the LEFT of frame, camera level at ear height. NO three quarter view. The far eye, far brow, far cheek and far nostril are hidden, the far ear completely occluded. Near ear and the ENTIRE back outline of the hair, nape and upper neck are visible. His nose tip points to the left of the frame. Show the whole head, including the top hair, cheek, ear, back hair and neck, and only the upper edge of the SAME navy jacket collar and grey shirt below. Match SAME scale and face-to-frame ratio. Thin margin at the top of hair, narrow margins at left and right. Slightly wider crop if needed. Long 150mm telephoto, undistorted technical side portrait. Same exact head shape, skull volume, proportions, facial identity, stubble pattern, dark slightly damp somewhat tousled hair and unretouched skin pores. His black hair neatly follows the skull in back with a few messy wisps going down to the nape of neck. Realistic sideburns and exposed ear with natural fine details. Same warm skin tone, freckles, shadowless soft flat cross-polarized studio scanner light as reference, no gloss. Same neutral face closed lips with a steady horizontal gaze to his left. Same gray solid background. NO text, collage, angles or insets.
```

### 눈꺼풀과 이마 · ref/closed.png

```text
Use case: precise-edit. Retain this IDENTICAL registration frame and subject of a fictional adult Korean man exact straight front face with the exact crop, stubble, pores, jaw, cheek, mouth nose ears shirt lighting colors freckles. Change ONLY these two details for a professional 3D scan modeling pass. 1. He has his eyes softly CLOSED and relaxed, as if right in the middle of a blink. Natural thin dark line of fine lashes below the normal smooth closed upper eyelids. Don't tense his brows. 2. His hair is combed straight BACK off his forehead and temples, ALL strands entirely clear of the skin of his forehead and his brow, like wet hair brushed ALL the way back with a comb, neat hairline exposed, maintain volume at the top. Both ears fully exposed too. Keep the EXACT same face. Neutral light on skin, straight-on perfectly level symmetrical camera, same gray background, highly detailed pore-level diffuse scan photograph. One single frame.
```
