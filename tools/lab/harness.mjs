import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const hash=data=>createHash('sha256').update(data).digest('hex');
// The timed offline harness has no dashboard, extra canvases or UI updates.
// Rebuild its precise bytes from the distributed live page for independent audit.
export function harness(file,output){
  const src=readFileSync(file,'utf8');
  const at=src.indexOf('<script type="application/octet-stream"'),start=src.indexOf('<script>',at),
    runner=src.indexOf('<script id="runner">',start),stop=src.indexOf('</script>',runner);
  assert.ok(at>0&&start>at&&runner>start&&stop>runner);
  const assets=src.slice(at,start).trimEnd()+'\n';
  const engine=src.slice(start+8,runner-9),measure=src.slice(runner+20,stop);
  const core=hash(engine),protocol=hash(measure);
  assert.ok(src.includes('globalThis.cmProtocol="'+protocol+'"'));
  const head='<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>청명역 • 성능 실험실</title><style>body {background:#101519;color:#eeedea}\n</style></head>\n<body><p id="phase">준비</p><canvas id="scene"></canvas>';
  const end='</script><script>globalThis.cmProtocol="'+protocol+'";</script><script>(()=>{globalThis.cmStart();})();\n</script></body></html>\n';
  const body=head+assets+src.slice(start,stop)+end;
  if(output)writeFileSync(output,body);
  return {core,protocol,assets:hash(assets),snapshot:hash(body)};
}
