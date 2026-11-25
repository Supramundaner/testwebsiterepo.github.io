import {firefox} from 'playwright';
export const launch=()=>firefox.launch({headless:!process.env.DISPLAY,env:{...process.env,MOZ_DISABLE_CONTENT_SANDBOX:'1',LIBGL_ALWAYS_SOFTWARE:'1'},firefoxUserPrefs:{'security.sandbox.content.level':0,'webgl.force-enabled':true,'gfx.webrender.software':true}});
