// Static artwork lives in a shadow root to keep the two scenes' styles independent.
export const fontFaces = `
@font-face{font-family:Book;src:url(/patterns/CormorantGaramond_400Regular.woff) format("woff");font-display:swap}
@font-face{font-family:Book;src:url(/patterns/CormorantGaramond_400Regular_Italic.woff) format("woff");font-style:italic;font-display:swap}
`;
export const orreryStyle = `
#pattern-stage {position:fixed;inset:0;display:block;opacity:0;transition-property:none;pointer-events:none;overflow:hidden;isolation:isolate}
html[data-pattern-flight] {overflow:hidden}
html[data-pattern-flight],html[data-pattern-flight] body{background:#02050a!important}
html[data-pattern-flight] #pattern-stage{z-index:1350;opacity:var(--reveal,0);pointer-events:auto}
html[data-pattern-flight=landed] #pattern-stage{overflow-y:auto;overscroll-behavior:contain}
html[data-pattern-flight] .concept-orrery{will-change:transform;transform-origin:0 0;pointer-events:none}
html[data-pattern-flight] :is(.orrery-world-labels,.orrery-detail-leader,.orrery-world-detail,.orrery-origin,.orrery-ecliptic-index,.chart-label,.chart-instrument svg,.orrery-intro,.orrery-header){opacity:var(--chrome,0)!important;transition:none!important}
html[data-pattern-flight=landed] .concept-orrery{visibility:hidden;will-change:auto}
#pattern-stage{scrollbar-width:none}
#pattern-stage::-webkit-scrollbar{display:none}
`;
export const roomStyle = `
*{box-sizing:border-box}
:host{color-scheme:dark;--ivory:#fff1d1;--ground:radial-gradient(ellipse at 48% 46%,#103d38,#072b29 40%,#04201f 65%,#021517 92%,#011213);--gold:#f8cb74;--rule:#bc9b5966}
.room{margin:0;min-height:100svh;display:flex;flex-direction:column;background:var(--ground);color:var(--ivory);font:18px Book,Georgia,serif}
#paper{position:fixed;width:100%;height:100%;pointer-events:none}
main,header{position:relative}
a,button{color:inherit;text-decoration:none;-webkit-tap-highlight-color:transparent}
button{cursor:pointer;background:none;border:0;font:inherit;padding:0}
:focus-visible{outline:2px solid #ffe0a1;outline-offset:4px}
header{display:flex;align-items:center;gap:2.1vw;padding:0 3vw;height:clamp(52px,6.5vh,76px);background:linear-gradient(#021215,#031c1cfa);border-bottom:1px solid var(--rule);box-shadow:0 2px 0 #041616,0 3px 0 #e4bb691c,0 7px 24px #010e0f55;font-size:clamp(17px,1.36vw,22px)}
.brand,.home,#motion{display:flex;align-items:center;min-height:42px}
.brand{margin-right:auto}
.brand span{font:34px/.8 Book;letter-spacing:-.145em;margin-right:24px;color:#ffdc95}
.brand small{text-transform:uppercase;letter-spacing:.38em;font:inherit;font-size:.84em;letter-spacing:.38em}
.home:after,.brand small:before{content:'';display:inline-block;height:1.15em;width:1px;vertical-align:middle;background:#b89961;margin-left:2.1vw}
.brand small:before{margin:0 24px 0 0}
.home svg{width:1.55em;color:#ebc37d;margin-right:.55em}
#motion{gap:12px}
#motion i{background:#010e0e;box-shadow:inset 0 2px 3px #0009}
#motion i:before{background:radial-gradient(circle at 33% 30%,#fff9cb,#e8b769 47%,#8d542a 75%,#ffe290);box-shadow:0 0 4px #e2a5376e}
#motion i{border:1px solid #e4c288;border-radius:20px;width:36px;padding:2px}
#motion i:before{content:'';display:block;width:13px;height:13px;border-radius:50%}
#motion[aria-checked=true] i{background:#966723}
#motion[aria-checked=true] i:before{margin-left:auto}
main{flex:1;display:grid;place-items:center;padding:8px 0}
.frame{width:min(100%, max(915px,calc((100svh - 120px) * 1.865)),2000px);container-type:inline-size}
.board{height:48cqw;position:relative;isolation:isolate}
h1{position:absolute;margin:0;left:3.35cqw;top:-2.1cqw;font-size:7.75cqw;line-height:1;letter-spacing:-.045em;font-weight:400;display:flex;align-items:baseline;text-shadow:0 3px 7px #001c17}
h1 svg:first-child{transform:translateY(1.65cqw);width:9.2cqw;margin:0 -2.85cqw -3.67cqw -.4cqw;overflow:visible}
h1 span{font-style:italic;padding-right:.1em;color:#ffedbd;background:linear-gradient(#fff1bc 26%,#fff5d1 55%,#ffda90 80%,#d99448);background-clip:text;-webkit-text-fill-color:transparent;text-shadow:none;filter:drop-shadow(0 2px 3px #0007)}
h1 .swash{position:absolute;left:17%;bottom:-12%;width:79%;overflow:visible}
.machine{position:absolute;width:48cqw;aspect-ratio:1;left:26cqw;top:0;border-radius:50%;background:radial-gradient(closest-side,#072d28 0%,#051e1b 85%,transparent 86%);box-shadow:0 13px 23px -8px #000c0d,0 0 0 .09cqw #b48c4c7a,0 0 0 .46cqw #051918,0 0 0 .5cqw #d7ad5f45,0 0 48px 5px #011514b8}
canvas{display:block;width:100%;height:100%;position:absolute;inset:0}
nav a{position:absolute;top:var(--y);display:flex;align-items:center;width:var(--w);min-height:44px;height:5cqw;transform:translateY(-50%);font-size:clamp(17px,2.28cqw,45px);white-space:nowrap;letter-spacing:-.017em;line-height:1.05;gap:.85cqw;text-shadow:0 2px 4px #00160e}
nav a:nth-child(1){--y:12.5cqw;--w:26.7cqw}
nav a:nth-child(2){--y:24cqw;--w:23.85cqw}
nav a:nth-child(3){--y:35.5cqw;--w:26.7cqw}
nav a:nth-child(4){--y:8.4cqw;--w:30.43cqw}
nav a:nth-child(5){--y:18.8cqw;--w:24.45cqw}
nav a:nth-child(6){--y:29.2cqw;--w:24.45cqw}
nav a:nth-child(7){--y:39.6cqw;--w:30.43cqw}
nav a:nth-child(-n+3){right:calc(50% + 46.95cqw - var(--w));text-align:right;justify-content:flex-end}
nav a:nth-child(n+4){left:calc(50% + 46.95cqw - var(--w));flex-direction:row-reverse;justify-content:flex-end}
nav a:after{content:'';background:linear-gradient(to right,#f0c77740,#c5a061 70%);flex:1;height:1px;pointer-events:none}
nav a:nth-child(n+4):after{transform:rotate(180deg)}
nav a:before{content:'';width:.74cqw;height:.74cqw;border-radius:50%;background:radial-gradient(circle at 38% 34%,#f2ffe9,#5db49d 18%,#11514c 46%,#031c1d 72%);order:1;margin-left:-.85cqw;box-shadow:0 0 0 .14cqw #75512c,0 0 0 .21cqw #edc87b}
nav a:nth-child(n+4):before{margin-right:-.85cqw;margin-left:0}
nav .proof{position:static;color:#ffda89;stroke-linejoin:round;inset:auto;flex:none;width:3.05cqw;height:3.05cqw;opacity:calc(.85 * var(--label,1))}
nav a.active .proof{opacity:var(--label,1);filter:drop-shadow(0 0 5px #ffb32c84) brightness(1.25)}
nav a.active,button:hover,a:hover{color:var(--gold)}
nav a.active{color:#ffdc8d;text-shadow:0 0 .9em #ffbd4f77}
nav a.active:after,nav a.active:before{background:#ffe0a3;box-shadow:0 0 7px #ffbb48,0 0 18px #fc9132}
nav a.active:before{background:#fffad5;box-shadow:0 0 0 .1cqw #c07821,0 0 0 .21cqw #ffdc7c,0 0 .88cqw .34cqw #ffae31}
.caption{text-align:center;font-size:clamp(21px,2.21cqw,43px);font-style:italic;padding:1.2cqw 0 .35cqw;line-height:1.3}
.caption{display:flex;align-items:center;justify-content:center;gap:clamp(16px,1.8cqw,38px)}
#enter{min-height:44px;display:inline-flex;align-items:center;padding:.32em 1.04em;white-space:nowrap;font:normal clamp(17px,1.55cqw,29px) Book,Georgia,serif;color:var(--gold);background:linear-gradient(110deg,#162b24,#142e28,#1a2c24);border:1px solid #d7b16db3;border-radius:2px;box-shadow:inset 0 0 0 3px #071f1b,inset 0 0 0 4px #e6bf682e,0 3px 14px #010a0b66}
#enter:after{content:"";height:.5em;width:1.2em;margin-left:.7em;background:currentColor;clip-path:polygon(0 42%,69% 42%,55% 0,100% 50%,55% 100%,69% 58%,0 58%)}
#enter:hover{color:#fff7cb;background:#334331;border-color:#ffde91}
#old-thread{opacity:0}
#motion:disabled{cursor:default}
nav a.active span{ text-decoration:underline;text-underline-offset:.18em;text-decoration-thickness:1px;text-decoration-color:#e9bd6380 }
nav a span{opacity:var(--label,1)}
@media(max-width:900px) and (orientation:portrait), (max-width:680px){
  header{font-size:16px;padding:0 4vw;gap:3vw}
  .home:after{margin-left:3vw}
  .brand small{display:none}
  .brand span{margin-right:6px;font-size:30px}
  #motion{gap:6px}
  #motion i{width:30px}
  #motion i:before{width:11px;height:11px}
  .frame{width:min(100%,max(335px,calc((100svh - 274px) * .765)))}
  .board{height:auto;display:flex;align-items:center;flex-direction:column}
  h1{position:relative;left:auto;top:auto;font-size:14cqw;line-height:1;margin-bottom:4cqw}
  h1 svg:first-child{transform:translateY(2.6cqw);width:15.1cqw;margin:0 -4.67cqw -5.9cqw -2cqw}
  .machine{position:relative;left:auto;width:min(89cqw,max(180px,calc(100svh - 414px)))}
  nav{display:grid;width:94cqw;grid-template:repeat(4,1fr)/1fr 1fr;grid-auto-flow:column;gap:0 3.6cqw;margin:1.8cqw 0}
  nav a:nth-child(n){position:static;width:auto;transform:none;height:10cqw;flex-direction:row;border-bottom:1px solid #d8af6038;letter-spacing:-.02em}
  nav a:after,nav a:before{display:none}
  nav .proof{width:6.15cqw;height:6.15cqw}
  nav .proof path{stroke-width:6.6}
  nav .proof path:first-child{display:none}
  nav a.active .proof{filter:brightness(1.2)}
  nav a:nth-child(n){justify-content:flex-start;padding-left:1.9cqw;font-size:clamp(16px,4.7cqw,30px);gap:1.75cqw}
  nav a:nth-child(-n+3){padding-left:4.5cqw}
  nav a:nth-child(7){grid-area:4/1/5/3;justify-content:center;padding-left:0}
  .home svg{display:none}
  nav a.active{border-color:#ffd47d;background:linear-gradient(0deg,#d799281c,transparent)}
   .caption{flex-direction:column;gap:4px;padding:1.5cqw 2cqw 0;font-size:clamp(19px,5.3cqw,32px)}
  #enter{padding:.25em .85em;border:1px solid #bc995689;border-radius:3px;font-size:clamp(18px,4.5cqw,24px);text-decoration:none}
  nav a.active span{text-decoration:none}
}
@media(max-height:630px) and (min-width:681px) and (orientation:landscape){
  h1{top:-.7cqw;font-size:7.3cqw}
  .frame{width:min(100%, max(680px,calc((100svh - 103px) * 1.85)))}
  header{height:42px} main{padding:2px 0}
  nav a{font-size:2.32cqw}
  h1 .swash{bottom:-7%}
}

#arm{z-index:2;pointer-events:none}

@media(max-height:510px) and (orientation:landscape) and (min-width:681px){
  .frame{width:100%}
  .board{--dial:min(42cqw,max(198px,100svh - 116px));height:max(198px,calc(100svh - 114px))}
  .machine{width:var(--dial);top:50%;left:50%;translate:-50% -50%}
  h1{font-size:6cqw;top:-.8cqw}
  h1 .swash{display:none}
  h1 svg:first-child{width:7cqw;margin:0 -2cqw -2.75cqw -.5cqw;transform:translateY(1.2cqw)}
  /* Place each pin on the 113 mm outer rail. The x offsets are
     sqrt((113/236)^2 - y^2), corrected for half the pin diameter. */
  nav a:nth-child(n){--pin:calc(var(--dial)*var(--x) - .37cqw);top:calc(50% + var(--dial)*var(--y));font-size:clamp(16px,2.45cqw,24px);min-height:40px;width:calc(47cqw - var(--pin))}
  nav a:nth-child(1){--x:.4395;--y:-.19}
  nav a:nth-child(2){--x:.4762;--y:.05}
  nav a:nth-child(3){--x:.3811;--y:.29}
  nav a:nth-child(4){--x:.349;--y:-.328}
  nav a:nth-child(5){--x:.466;--y:-.109}
  nav a:nth-child(6){--x:.466;--y:.109}
  nav a:nth-child(7){--x:.349;--y:.328}
  nav a:nth-child(-n+3){right:calc(50% + var(--pin))}
  nav a:nth-child(n+4){left:calc(50% + var(--pin))}
  .caption{font-size:19px;padding:0 4px}
  nav .proof{width:3.2cqw;height:3.2cqw}
}

@media(max-width:680px) and (max-height:708px) and (orientation:portrait){
  header{height:46px}
  main{padding:2px 0}
  h1{font-size:38px;margin-bottom:8px}
  h1 svg:first-child{width:42px;margin:0 -13px -17px -4px;transform:translateY(7px)}
  .machine{width:min(78cqw,max(160px,calc(100svh - 379px)))}
  nav{margin:4px 0 0}
  nav a:nth-child(n){height:44px;font-size:clamp(16px,4.62cqw,20px)}
  .caption{font-size:clamp(17px,5cqw,19px);padding:4px 2px 0;gap:2px}
  #enter{min-height:44px;padding:.15em .75em;font-size:18px}
}
`;
export const flightStyle = `
.room{position:relative;min-height:100dvh;background:none;opacity:1}
.field{position:fixed;inset:0;opacity:0;background:var(--ground)}
.world{position:absolute;top:0;left:0;width:960px;height:960px;transform-origin:0 0;visibility:hidden;pointer-events:none}
.machine{visibility:hidden;pointer-events:none;}
.machine:after{content:'';position:absolute;inset:1.4%;z-index:4;border-radius:50%;pointer-events:none;opacity:var(--glass,1);background:radial-gradient(ellipse at 32% 23%,#fff4ae44,transparent 39%,#02151133 67%,#061012ae 97%);box-shadow:inset 6px 6px 16px #fed58293,inset -12px -12px 22px #010912cc}
h1, header, .caption, nav a,#paper{opacity:0}


nav a:after{transform-origin:right center;transform:scaleX(var(--leader,0))}
nav a:nth-child(n+4):after{transform-origin:left center;transform:scaleX(var(--leader,0));background:linear-gradient(to left,#f0c77740,#c5a061 70%)}
nav a.active:nth-child(n+4):after{background:#ffe0a3}
.beacon{position:absolute;top:0;left:0;width:3.6px;height:3.6px;border-radius:50%;background:#fff2b1;box-shadow:0 0 4px 1px #ffd266,0 0 9px 3px #ffad4155;pointer-events:none;opacity:0;z-index:4}
h1[tabindex="-1"]:focus{outline:none}
.skip{position:fixed;left:max(18px,env(safe-area-inset-left));bottom:max(16px,env(safe-area-inset-bottom));color:#ffdfa0;border:1px solid #d9b87577;border-radius:4px;min-height:44px;padding:5px 16px;font:17px Book,Georgia,serif;background:#041b18dc;z-index:5}
.skip:hover{background:#10352e;color:#fff3d1}
`;
export const markup = `
<canvas id="paper" aria-hidden="true"></canvas>
<header>
  <a href="/" class="brand"><span>JP</span><small>Josh Pila</small></a>
  <a href="/" class="home"><svg aria-hidden="true" viewBox="0 0 36 32" fill="none" stroke="currentColor" stroke-width="1.2"><circle cx="18" cy="16" r="10"/><path d="M26 8C40 6 36 13 19 19S-4 23 8 14"/><circle fill="currentColor" cx="6.7" cy="21.6" r="1.65"/><path d="m29 1 1.2 3.8L34 6l-3.8 1.2L29 11l-1-3.8L24 6l4-1.2Z" fill="currentColor" stroke="none"/></svg>Return to Orrery</a>
  <button type="button" role="switch" aria-checked="false" id="motion">Reduce motion <i></i></button>
</header>
<main>
  <div class="frame">
    <section class="board" aria-label="Patterns">
      <h1 aria-label="Patterns"><svg viewBox="0 0 115 121" role="img" aria-label="P">
        <defs><linearGradient id="leaf" x1="0" x2=".9" y1="0" y2=".85"><stop stop-color="#f7dd97"/><stop offset=".4" stop-color="#ffdf8a"/><stop offset=".65" stop-color="#c68933"/><stop offset="1" stop-color="#ffdc7b"/></linearGradient></defs>
        <g fill="none" stroke="#c89549" stroke-width=".65">
          <path d="M16 99C-8 89 19 70 26 61C48 29 7 15 9 42C11 54 26 46 18 39 M11 77C32 52 62 87 93 53C116 27 84 -3 60 12 M30 97C51 90 58 105 87 94S114 112 102 109Q96 107 100 103"/>
          <path d="M22 10H81V69H22zM22 10V105H81V69M45 69V105M22 83H45M36 69V83" opacity=".55"/>
          <path d="M81 10A59 59 0 0 0 22 69A36 36 0 0 0 58 105A23 23 0 0 0 81 82A13 13 0 0 0 68 69A10 10 0 0 0 58 79A6 6 0 0 0 64 85A4 4 0 0 0 68 81A2 2 0 0 0 66 79"/>
        </g>
        <path fill="url(#leaf)" fill-rule="evenodd" d="M15 9H59C105 9 101 63 56 63H45V89Q45 98 59 98V100H16V98Q31 98 31 89V20Q31 11 15 11Z M45 12V60H55C82 60 83 12 56 12Z"/>
        <path fill="none" stroke="#75451f" stroke-width=".85" d="M38 14Q47 22 38 29T38 44T38 59T38 74T38 89L38 97M38 14Q29 22 38 29T38 44T38 59T38 74T38 89"/>
        <path fill="#f4c86c" d="M10 36l2 5-2 5-2-5zm57 40 2 4-2 4-2-4zm35 25 2 3-2 3-2-3z"/>
      </svg><span>atterns</span><svg class="swash" viewBox="0 0 278 28" aria-hidden="true" fill="none" stroke="#eabc6c">
        <path d="M3 11C22 39 67 -2 44 3C21 8 61 29 121 15S213 -5 270 14M37 15Q63 7 127 13T229 14" stroke-width=".9"/>
        <path d="M258 13l6 -1 3 -6 3 6 6 1 -6 1 -3 6 -3 -6Z" fill="#f6ce84" stroke="none"/>
      </svg></h1>
      <div class="machine" role="img" aria-label="Two hinged brass arms on a circular rail wind a gold thread into the selected pattern">
        <canvas id="plate" width="900" height="900"></canvas>
        <canvas id="old-thread" aria-hidden="true" width="1" height="1"></canvas>
        <canvas id="thread" width="900" height="900"></canvas>
        <canvas id="arm" width="900" height="900"></canvas>
      </div>
      <nav aria-label="Preview a lab">
        <a href="/patterns/cipher-lab/"><span>Cipher Lab</span></a>
        <a href="/patterns/chaos-lab/"><span>Chaos Lab</span></a>
        <a href="/patterns/magic-squares/"><span>Magic Squares</span></a>
        <a href="/patterns/life/"><span>Conway’s Life</span></a>
        <a href="/patterns/flux-chamber/" class="active" aria-current="true"><span>Flux Chamber</span></a>
        <a href="/patterns/6174/"><span>The Road to 6174</span></a>
        <a href="/patterns/paisley-atlas/"><span>Paisley Atlas</span></a>
      </nav>
    </section>
    <div class="caption" aria-live="polite"><span id="question">How does a current find its path?</span><a id="enter" href="/patterns/flux-chamber/">Open Flux Chamber</a></div>
  </div>
</main>
`;
