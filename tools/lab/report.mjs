import {gather,publish} from './bundle.mjs';
console.log('Published',await publish(gather(process.argv[2]||'field')));
