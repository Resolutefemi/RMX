(()=>{var e={};e.id=40,e.ids=[40],e.modules={261:(e,t,r)=>{"use strict";r.r(t),r.d(t,{GlobalError:()=>a.a,__next_app__:()=>c,pages:()=>x,routeModule:()=>m,tree:()=>d});var s=r(5239),o=r(8088),n=r(8170),a=r.n(n),i=r(893),l={};for(let e in i)0>["default","tree","pages","GlobalError","__next_app__","routeModule"].indexOf(e)&&(l[e]=()=>i[e]);r.d(t,l);let d={children:["",{children:["docs",{children:["__PAGE__",{},{page:[()=>Promise.resolve().then(r.bind(r,8232)),"C:\\Users\\ariyo\\Downloads\\RMX\\website\\src\\app\\docs\\page.tsx"]}]},{}]},{layout:[()=>Promise.resolve().then(r.bind(r,4431)),"C:\\Users\\ariyo\\Downloads\\RMX\\website\\src\\app\\layout.tsx"],"not-found":[()=>Promise.resolve().then(r.t.bind(r,7398,23)),"next/dist/client/components/not-found-error"],forbidden:[()=>Promise.resolve().then(r.t.bind(r,9999,23)),"next/dist/client/components/forbidden-error"],unauthorized:[()=>Promise.resolve().then(r.t.bind(r,5284,23)),"next/dist/client/components/unauthorized-error"]}]}.children,x=["C:\\Users\\ariyo\\Downloads\\RMX\\website\\src\\app\\docs\\page.tsx"],c={require:r,loadChunk:()=>Promise.resolve()},m=new s.AppPageRouteModule({definition:{kind:o.RouteKind.APP_PAGE,page:"/docs/page",pathname:"/docs",bundlePath:"",filename:"",appPaths:[]},userland:{loaderTree:d}})},846:e=>{"use strict";e.exports=require("next/dist/compiled/next-server/app-page.runtime.prod.js")},3033:e=>{"use strict";e.exports=require("next/dist/server/app-render/work-unit-async-storage.external.js")},3295:e=>{"use strict";e.exports=require("next/dist/server/app-render/after-task-async-storage.external.js")},3873:e=>{"use strict";e.exports=require("path")},6487:()=>{},8232:(e,t,r)=>{"use strict";r.r(t),r.d(t,{default:()=>o});var s=r(7413);function o(){return(0,s.jsxs)("div",{className:"mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8",children:[(0,s.jsx)("h1",{className:"text-4xl font-extrabold tracking-tight text-white",children:"Documentation"}),(0,s.jsx)("p",{className:"mt-3 text-slate-400",children:"Quickstart guides for the RMX binary format, pure-Dart Flutter runtime, React Web runtime, and Rust CLI."}),(0,s.jsxs)("div",{className:"mt-10 space-y-10",children:[(0,s.jsxs)("section",{id:"quickstart",className:"rounded-2xl border border-rmx-border bg-rmx-surface p-6",children:[(0,s.jsx)("h2",{className:"text-xl font-bold text-white",children:"1. Quickstart"}),(0,s.jsx)("pre",{className:"mt-3 overflow-x-auto rounded-xl bg-rmx-bg p-4 font-mono text-xs text-blue-300",children:`git clone https://github.com/Resolutefemi/RMX.git
cd RMX
cd website && npm install && npm run dev`})]}),(0,s.jsxs)("section",{id:"flutter",className:"rounded-2xl border border-rmx-border bg-rmx-surface p-6",children:[(0,s.jsx)("h2",{className:"text-xl font-bold text-white",children:"2. Flutter Runtime (Pure Dart \xb7 Zero NDK)"}),(0,s.jsx)("p",{className:"mt-2 text-sm text-slate-400",children:"Drop `rmx_flutter` into your Flutter app — no C++ compiler, no NDK, no watermarks."}),(0,s.jsx)("pre",{className:"mt-3 overflow-x-auto rounded-xl bg-rmx-bg p-4 font-mono text-xs text-blue-300",children:`final controller = RmxController()..setNumber('mood', 0.75);

RmxPlayer.binaryAsset(
  'assets/mascot.rmxb',
  controller: controller,
  width: 240,
  height: 240,
);`})]}),(0,s.jsxs)("section",{id:"react",className:"rounded-2xl border border-rmx-border bg-rmx-surface p-6",children:[(0,s.jsx)("h2",{className:"text-xl font-bold text-white",children:"3. React / Web Runtime (`@rmx/react`)"}),(0,s.jsx)("pre",{className:"mt-3 overflow-x-auto rounded-xl bg-rmx-bg p-4 font-mono text-xs text-blue-300",children:`import { RmxPlayer } from '@/components/RmxPlayer';

<RmxPlayer
  scene={scene}
  width={320}
  height={320}
  inputs={{ mood: 0.6 }}
  triggers={{ onPress: count }}
/>`})]}),(0,s.jsxs)("section",{id:"cli",className:"rounded-2xl border border-rmx-border bg-rmx-surface p-6",children:[(0,s.jsx)("h2",{className:"text-xl font-bold text-white",children:"4. Rust CLI & `BlendState1D`"}),(0,s.jsx)("p",{className:"mt-2 text-sm text-slate-400",children:'Use `type: "blend1d"` in any state machine layer to blend smoothly between sorted animation stops driven by a numeric input.'}),(0,s.jsx)("pre",{className:"mt-3 overflow-x-auto rounded-xl bg-rmx-bg p-4 font-mono text-xs text-blue-300",children:`{
  "Blend": {
    "type": "blend1d",
    "input": "mood",
    "stops": [
      { "value": 0, "animation": "Calm" },
      { "value": 1, "animation": "Excited" }
    ]
  }
}`})]})]})]})}},8335:()=>{},9121:e=>{"use strict";e.exports=require("next/dist/server/app-render/action-async-storage.external.js")},9294:e=>{"use strict";e.exports=require("next/dist/server/app-render/work-async-storage.external.js")}};var t=require("../../webpack-runtime.js");t.C(e);var r=e=>t(t.s=e),s=t.X(0,[909,543],()=>r(261));module.exports=s})();