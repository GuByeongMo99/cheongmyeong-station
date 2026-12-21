// A disables only named work-saving strategies. B keeps the shipped pipeline.
// A and B always use the same loaded scene, resolution, lights and wet shaders.
export const bits={shadow:1,reflection:2,area:4,visibility:8,depth:16,opaque:32,batch:64,lod:128,pier:256,history:512};
const group=(...names)=>names.reduce((n,k)=>n|bits[k],0);
export const methods={
  route:{name:'렌더링 최적화 묶음',off:group('shadow','reflection','area','visibility','depth','opaque','batch','lod','pier'),
    short:'여러 기법을 함께 썼을 때',note:'아래 절감 기법 9개를 함께 전환합니다. 먼 도시의 잔상 처리는 양쪽에 유지합니다. 공통으로 조명 베이크와 기본 화면 밖 제거를 씁니다.'},
  stable:{name:'형상 유지 묶음',off:group('shadow','reflection','area','visibility','depth','batch'),
    short:'양쪽에 같은 정밀도와 재질',note:'그림자와 반사 재사용, 반사 범위, 가시성, 깊이 선처리, 묶음 그리기만 전환합니다. LOD와 재질은 양쪽 모두 출시 설정입니다. 반사를 재투영할 때 픽셀이 달라질 수 있습니다.'},
  shadow:{name:'손전등 그림자 재사용',short:'고정된 조명과 카메라',note:'A는 같은 위치에서도 그림자와 간접광을 다시 그립니다. B는 자세와 주변 상태가 같을 때 이전 두 지도를 씁니다.'},
  reflection:{name:'수면 반사 재사용',short:'정지와 이동을 따로 확인',note:'A는 보이는 수면의 반사 장면을 매번 그립니다. B는 고정 시 재사용하고 작은 이동은 이전 반사에 다시 투영합니다. 물결은 계속 움직입니다.'},
  area:{name:'반사 영역 제한',short:'수면이 차지한 화면만 그리기',note:'지하의 평면 반사에서 A는 전체 반사 버퍼에 그립니다. B는 물에 닿는 화면 영역과 시야만 남깁니다. 지도 크기는 같습니다.'},
  visibility:{name:'가려진 구역과 뒷면 생략',short:'실내 구조를 이용한 가시성 검사',note:'A는 시야 밖, 수면 아래의 기본 제거를 유지합니다. B는 계단·벽·기둥 뒤의 셀과 눈에 닿지 않는 방향의 삼각형도 제외합니다.'},
  depth:{name:'깊이 먼저 그리기',short:'복잡한 재질의 중복 계산 절감',note:'B는 큰 불투명 면과 일부 근접 장비의 실제 면을 깊이 버퍼에 먼저 그립니다. 그만큼 그리기 요청이 늘어날 수 있습니다.'},
  opaque:{name:'불투명 재질 전용 경로',short:'뚫린 면에만 버리기 검사',note:'A는 역의 불투명 표면에도 일반 재질을 적용합니다. B는 구멍이 없는 주 시점 표면에서 불필요한 픽셀 폐기 검사를 줄입니다.'},
  batch:{name:'역내 사물 묶음 그리기',short:'같은 재질의 명령을 묶기',note:'A는 사물별로 제출하고 B는 정적인 중·원거리 장비를 불투명 여부에 따라 묶습니다. WEBGL_multi_draw 지원이 필요합니다.'},
  lod:{name:'화면 크기에 따른 정밀도',short:'보이는 크기만큼 삼각형 선택',note:'A는 장비의 최고 정밀도 메시를 매번 사용합니다. B는 네 단계 중 투영 크기에 맞는 메시를 고릅니다. 중·원거리 메시에서만 묶음 그리기가 작동합니다.'},
  isolated:{name:'정밀도만 분리 측정',off:bits.lod|bits.batch,also:bits.batch,short:'양쪽 모두 묶음 그리기 해제',note:'A와 B 모두 묶음 그리기를 끕니다. A의 최고 정밀도 메시와 B의 화면 크기별 메시를 직접 비교합니다.'},
  pier:{name:'선착장 조명 미리 계산',short:'고정 조명의 가림 정도를 정점에 저장',note:'A는 선착장 주요 구조물에 드리운 조명의 차폐를 매 픽셀에서 검사합니다. B는 빌드할 때 저장한 정점 값을 보간합니다.'},
  history:{name:'먼 도시의 흔들림 완화',short:'안정성을 위해 쓰는 비용',note:'A는 현재 프레임만 씁니다. B는 이동할 때 먼 건물의 이전 픽셀을 현재 위치로 맞춰 섞습니다. 비용과 깜빡임은 따로 판단합니다.'},
  control:{name:'대조군 · 같은 설정 두 번',off:0,short:'반복했을 때의 자연 변동',note:'A와 B 모두 출시 설정을 유지합니다. 같은 작업에서 나타나는 차이가 측정 환경의 흔들림입니다.'}
};
for(const [k,m] of Object.entries(methods)){
  m.off??=bits[k];m.also??=0;
  if(!Number.isInteger(m.off))throw Error('Unknown switch '+k);
}
export const scenes={
  hold:['침수 터널 · 정지','whiteout',0],
  walk:['침수 터널 · 이동','whiteout',.022],
  platform:['승강장 · 이동','platform',.021],
  cabin:['전동차 안 · 이동','aisle',.009],
  track:['전동차 앞 · 이동','trainFace',.014],
  camp:['무전기와 야영지 · 이동','camp',.011],
  panel:['배전반 · 정지','panel',0],
  flood:['낮은 수면 · 이동','reflectionTest',.016],
  stair:['계단 · 이동','stairs',.021],
  bank:['강변 전망대 · 이동','river',.022],
  quay:['선착장 · 이동','pierSun',.013],
  pontoon:['침수 경사로 · 이동','pontoons',.014],
  skyline:['아파트 · 이동','blocks',.022],
  voyage:['운항 중 조종석','helm',.04]
};
export const suites={
  quick:['route/hold','route/walk','route/platform','route/quay','control/walk'],
  cache:['shadow/hold','shadow/walk','reflection/hold','reflection/walk','reflection/platform','reflection/bank','reflection/voyage','control/walk'],
  geometry:['visibility/platform','visibility/walk','depth/platform','opaque/platform','batch/platform','lod/platform','isolated/platform','control/platform'],
  water:['area/walk','area/platform','reflection/flood','reflection/bank','pier/quay','history/skyline','control/skyline'],
  common:['control/platform','control/walk','control/quay','control/skyline','route/hold','route/walk','route/platform','route/quay','stable/platform','shadow/hold','shadow/walk','reflection/hold','reflection/platform','area/walk','visibility/platform','depth/camp','opaque/platform','batch/platform','lod/platform','isolated/platform','pier/quay','history/skyline'],
  full:[
    'control/hold','control/walk','control/platform','control/quay','control/skyline','control/bank','control/camp',
    'stable/hold','stable/walk','stable/platform','stable/camp','stable/bank',
    'route/hold','route/walk','route/platform','route/cabin','route/track','route/camp','route/stair','route/quay','route/pontoon','route/bank',
    'shadow/hold','shadow/panel','shadow/walk','reflection/hold','reflection/walk','reflection/platform','reflection/track','reflection/flood','reflection/bank','reflection/voyage',
    'area/walk','area/platform','area/track',
    'visibility/platform','visibility/stair','visibility/walk','visibility/cabin',
    'depth/platform','depth/camp','depth/walk','depth/quay','opaque/platform','opaque/walk','opaque/cabin',
    'batch/platform','batch/walk','batch/camp','lod/platform','lod/walk','lod/camp','lod/quay',
    'isolated/platform','isolated/walk','isolated/camp','pier/quay','pier/pontoon','history/skyline','history/bank'
  ]
};
export const displays={
  high:{width:1920,height:1080,mode:'native',label:'1920 × 1080  ·  고화질'},
  mid:{width:1280,height:720,mode:'native',label:'1280 × 720  ·  고화질'},
  eco:{width:960,height:540,mode:'eco',label:'960 × 540  ·  성능'}
};
export function unpack(id){
  const [method,scene]=id.split('/'),m=methods[method],s=scenes[scene];
  if(!m||!s)throw Error('Unknown case '+id);
  return {id,method,scene,m,s};
}
