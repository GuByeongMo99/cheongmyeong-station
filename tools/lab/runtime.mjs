import {initialize} from './runner.mjs';
// Identical rendering and measurement code for the CLI and a user's live tab.
globalThis.cmStart=()=>{
  if(!globalThis.cmReady)globalThis.cmReady=initialize(document.getElementById('scene')).then(v=>{
    globalThis.cmBench=v;return v.info;
  });
  return globalThis.cmReady;
};
