// Components and alternate conditions are individual entries. Scene keys
// connect an isolated fitting back to an appropriate view of the whole.
const groups=[
 ['침수 경사로',`
closedNotice 경고판과 사슬 pontoons -21 15
stanchion 난간 지주 pontoons 30 17
boom 주황색 가로대 pontoons 23 18
column 전선관과 기둥 pontoons 27 10
pontoon 파손된 부잔교 ramp 30 30
tread 미끄럼 방지판 ramp 30 32`],
 ['승강장',`
settee 타공판 의자 bench -23 20
receiver 여울의 수신기 bench -29 14
timepiece 양면 시계 clockface 26 13
nameRim 역명판 테두리 stop0
wallSign 청명역 안내판 stop0
hanging 선로 B-17 표지 stationSign
reliefSign 구호소 표지 stationSign
map 비상 대피도 stop0
smallMap 작은 대피도 camp
danger 접근 금지판 buffers
lockers 물품 보관함 stoptail
archive 배수실 사물함 stoptail
pumpRoom 배수실 봉쇄문 stoptail
fireBox 소화전함 hydrantCase
barrier 접이식 차단대 buffers
buffers 차막이 buffers
endRail 단부 난간 buffers
operator 방재 셔터 개폐기 call
curtainDoor 방재 셔터 shutterUp
guides 셔터 안내 레일 shutterUp
banister 계단 손잡이 aboveStair 52 9
noses 계단 미끄럼 방지재 aboveStair -28 31
outerNosings 바깥 계단코 aboveStair 28 31
pitRail 보수 계단 난간 stop0 61 18`],
 ['배전반과 선로',`
cubicle 배전반 외함 panel
switchboard B-17 차단기 activeFuse -24 15
hydrant 소화전 밸브 waterValve 24 16
bulkhead 터널 방습등 bulkhead
grate 배수실 철판문 nearFlood
signalHead 신호기 entryLamp
junction 전원함 junction
gauge 선로 수위계 junction
marker 회로 표지 panel
railNotice 선로 주의판 junction
saddle 케이블 고정대 railJoint
terminator 종단 연결함 railJoint
trapeze 전선관 행거 stop2
pipeClamps 케이블 클램프 stop2
lineCoupling 전선관 이음쇠 stop2
serviceLead 신호기 인입선 nearFlood
severedLead 끊긴 통신선 nearFlood
raceway 종착벽 덕트 buffers
twinRiser 승강기 입상관 buffers`],
 ['구호소',`
chest 금속 공구함 camp 24 23
ration 비상식량 상자 camp -28 22
journal 펼친 근무 일지 journalPad 12 62
receipt 수령 대장 receipt -13 64
canteen 법랑 물병 tea
cup 법랑 컵 tea 25 31
sealed 밀봉 통조림 canline
plainTin 무지 통조림 canline
openTin 개봉한 빈 캔 canline -27 37
quilt 침낭 roll 28 25
coolQuilt 청록색 침낭 roll 23 27
intercom 창구 인터폰 intercom
bulletin 급수 게시판 annex
notices 배급소 게시판 camp
binders 제본 대장 annex
shelves 철제 서가 annex
servingDesk 배급대 camp
stallHead 안내소 차양 annex
rainCover 천막과 끝실 canopyEdge
boothEnds 구호소 창틀 annex
hatchBoards 덧댄 판자 annex`],
 ['4107호',`
locker 예비품함 spare
link 도자기 퓨즈 spare
headlights 전조등과 소켓 lampCab
wipers 와이퍼와 통풍구 windshield
coupler 연결기와 호스 coupler
truck 차륜과 현가장치 bogie -30 19
skirt 하부 기기함 bogie
cabTrim 운전대와 좌석 driverView
cabDoor 운전실 손잡이 driverView
carDoors 객실 출입문 serviceBench
lostDoor 이탈한 출입문 serviceBench
benchBay 객실 장의자 serviceBench
bayFour 좌석과 손잡이 4개 loopGrip
bayTwo 좌석과 손잡이 2개 loopGrip
tubeStrip 객실 형광등 loopGrip 22 -26
cabTube 운전실 형광등 driverView 20 -22`],
 ['출구와 강변',`
station 교신소 송수신기 fieldStation 19 16
relayBench 접이식 정비함 fieldStation
groundMast 안테나 지주 fieldStation
yagi 7소자 안테나 fieldStation
entrance 1번 출구 shutterUp
raftersStairs 유리 채광지붕 aboveStair
storefront 한들전파사 kioskFront
shopCanopy 접이식 차양 kioskFront
boarded 봉쇄된 상점 kioskFront
lineCase 옥외 배전함 wallPack
substation 수전 설비 wallPack
subReverse 수전 설비 반대편 wallPack
promenade 강변 난간 guardClose
guardNotice 추락 주의판 guardClose
guardTail 강변 난간 끝 guardClose
guardOpen 입구 난간 guardClose
sideRails 옆 난간 guardClose
sideTail 옆 난간 끝 guardClose
sideNotice 침수 경계판 guardClose
parkBench 목재 벤치 westBench
brokenSeat 파손된 벤치 westBench
streetlight 가로등 westBench
slant 기울어진 가로등 westBench
trench 배수로 뚜껑 westBench 26 45
treeBed 화단과 뿌리 treeBed 26 28
backBed 뒤쪽 화단 treeBed 30 33`],
 ['해솔호',`
consoleDesk 조타대와 계기 helm -24 22
outboard 선외기 skipper
pedestal 조타 의자 skipper
lazarette 선미 작업대 skipper
hatch 선수 해치 hatch 17 38
fender 방현재와 매듭 bow
ringBracket 구명환 고정대 bow
lifeRing 구명환 bow`],
 ['강나루',`
harbour 나루 라디오 tickets 20 14
thermos 보온병과 컵 tickets -19 19
case 여행 가방 desk -20 17
parcel 나룻짐 desk
counter 매표대와 탁상종 tickets 18 26
information 승선 안내판 desk
chart 여객선 노선도 desk
shutter 창틀과 시간표 desk
files 서가와 선풍기 desk
serviceDoor 직원 출입구 service
rafters 차양 철골 rafters
ruin 잔교와 운반차 chain 28 23
wharfLamp 선착장 조명 rafters 27 -18
seat 목재 장의자 pierSun
barrel 윤활유 드럼 drums
oil 방청유 드럼 drums
timberPile 말뚝과 밧줄 fenders
mooringCap 계류 고리 fenders
bumper 고무 완충대 fenders
tyre 타이어와 결속구 fenders
ladder 승선 사다리 ladder
railPost 난간 기둥 chain
railSpan 난간과 강선 chain
rescueRing 구명환과 둘레줄 chain
safetyChain 긴 안전 사슬 chain
shortChain 짧은 안전 사슬 chain`]
];

export const library=groups.flatMap(([area,list])=>list.trim().split('\n').map(line=>{
  const [id,rest,photo,angle,pitch]=line.trim().match(/^(\w+) (.+) ([a-zA-Z][a-zA-Z0-9]*)(?: (-?\d+) (-?\d+))?$/).slice(1);
  return {id,title:rest,area,photo,angle:Number(angle??22),pitch:Number(pitch??15)};
}));
export const featured={
  pontoons:'closedNotice',ramp:'pontoon',panel:'cubicle',activeFuse:'switchboard',panelLink:'switchboard',entryGlands:'cubicle',
  waterValve:'hydrant',bulkhead:'bulkhead',bench:'settee',clockface:'timepiece',call:'operator',stoptail:'lockers',hydrantCase:'fireBox',
  stationSign:'reliefSign',entryLamp:'signalHead',junction:'junction',buffers:'buffers',camp:'servingDesk',annex:'hatchBoards',journalPad:'journal',receipt:'receipt',
  intercom:'intercom',tea:'cup',canline:'openTin',roll:'quilt',canopyEdge:'rainCover',trainFace:'headlights',coupler:'coupler',
  windshield:'wipers',lampCab:'headlights',bogie:'truck',driverView:'cabTrim',serviceBench:'benchBay',loopGrip:'bayTwo',spare:'locker',
  aboveStair:'banister',shutterUp:'guides',kioskFront:'storefront',wallPack:'substation',guardClose:'promenade',
  westBench:'parkBench',treeBed:'treeBed',fieldStation:'station',helm:'consoleDesk',skipper:'pedestal',hatch:'hatch',bow:'fender',
  pierSun:'seat',tickets:'counter',desk:'shutter',service:'serviceDoor',drums:'barrel',chain:'safetyChain',ladder:'ladder',
  rafters:'wharfLamp',fenders:'tyre',face:'railSpan'
};
