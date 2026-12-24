(() => {
  'use strict';
  if (customElements.get('ui-fillin')) return;

  // 品牌色票：所有 *-color 屬性與 line-color 都可直接使用這些名稱（不分大小寫）
  const BRAND = {
    base: '#0C0D0C',
    shell: '#C6C7BD',
    vanilla: '#DBEDD8',
    yellow: '#E3D322',
    brave: '#4F8BFF',
    pink: '#FF91D7',
    /* 新色票 */
    red: '#EF6661',
    green: '#71CD76',
    blue: '#5DBAE8',
    violet: '#B484E8',
    gray: '#86877F',
    /* 新增色 */
    key: '#51DBCF',
    calm: '#A3C4BC',
    quiet: '#8EA4DE',
    sage:  '#96AE76',
    playful: '#FFA987',
    urgent: '#FF2E63',
    energetic: '#B6FF00',
    dreamy: '#C394CD',
    salmon: '#FFC88A',
    'bg-alternative': '#2D2D2D'
  };
  // 別名：bg / background 都指向底層背景色 base
  const BRAND_ALIAS = { bg: 'base', background: 'base' };
  const MIN_ALPHA = 0.78;

  const BRAND_VARS = Object.keys(BRAND).map((k) => `--uf-c-${k}:${BRAND[k]};`).join('');

  const CSS = `
ui-fillin{
  ${BRAND_VARS}
  --uf-bg:var(--uf-c-base);--uf-text:var(--uf-c-shell);--uf-accent:var(--uf-c-shell);
  --uf-ok:var(--uf-c-green);--uf-bad:var(--uf-c-red);
  --uf-blank:var(--uf-accent);--uf-picked:var(--uf-blank);--uf-menu:var(--uf-bg);
  --uf-hover:var(--uf-accent);--uf-head:var(--uf-accent);--uf-btn:var(--uf-accent);--uf-alert:var(--uf-accent);
  --uf-line-rgb:198,199,189;--uf-line-a:0.78;
  --uf-line:rgba(var(--uf-line-rgb),var(--uf-line-a));
  --uf-sans:"Noto Sans TC","PingFang TC","Microsoft JhengHei",system-ui,sans-serif;
  --uf-serif:Georgia,"Noto Serif TC","PMingLiU",serif;
  --uf-font-size:1.125rem;
  --uf-line-height:1.4;
  --uf-root-padding:8px;--uf-main-padding:8px;--uf-blank-padding:2px 6px;
  --uf-menu-padding:6px;--uf-option-padding:4px 10px;--uf-ans-padding:8px;
  --uf-btn-padding:3px 10px;--uf-btn-font-size:calc(var(--uf-font-size) * 0.8);--uf-btn-radius:5px;
  --uf-blank-max-width:20rem;--uf-menu-max-width:24rem;--uf-menu-max-height:60vh;
  --uf-border-width:2px;--uf-radius:6px;
  display:block;position:relative;box-sizing:border-box;width:100%;
  padding:var(--uf-root-padding);border:var(--uf-border-width) solid var(--uf-line);background:var(--uf-bg);color:var(--uf-text);
  font:var(--uf-font-size)/var(--uf-line-height) var(--uf-sans);
}
ui-fillin main-box{display:block;box-sizing:border-box;padding:var(--uf-main-padding);font-family:var(--uf-serif);font-size:calc(var(--uf-font-size) * 1.05);line-height:var(--uf-line-height)}
ui-fillin main-box p{margin:0 0 6px}
ui-fillin main-box p:last-child{margin-bottom:0}
ui-fillin main-box ul,ui-fillin main-box ol{margin:0;padding:0;list-style:none}
ui-fillin main-box li{margin:0 0 6px}
ui-fillin main-box li:last-child{margin-bottom:0}
ui-fillin main-box:empty,ui-fillin ans-box:empty{display:none}

ui-fillin .uf-blank{display:inline-flex;align-items:center;gap:4px;box-sizing:border-box;max-width:var(--uf-blank-max-width);margin:0 2px;padding:var(--uf-blank-padding);
  vertical-align:baseline;white-space:nowrap;appearance:none;background:transparent;color:var(--uf-blank);border:1px solid var(--uf-blank);border-radius:var(--uf-radius);
  font:var(--uf-font-size)/var(--uf-line-height) var(--uf-sans);cursor:pointer}
ui-fillin .uf-blank .uf-no{font-weight:700}
ui-fillin .uf-blank .uf-no::after{content:"."}
ui-fillin .uf-blank[data-no-dot="1"] .uf-no::after{content:""}
ui-fillin .uf-blank .uf-val{overflow:hidden;text-overflow:ellipsis}
ui-fillin .uf-blank .uf-mark{font-weight:700}
ui-fillin .uf-blank .uf-mark:empty{display:none}
ui-fillin .uf-blank:not(:disabled):hover,ui-fillin .uf-blank.is-open{box-shadow:inset 0 0 0 1px var(--uf-blank)}
ui-fillin .uf-blank.is-picked{background:var(--uf-picked);border-color:var(--uf-picked);color:var(--uf-bg)}
ui-fillin .uf-blank.is-ok{background:transparent;color:var(--uf-ok);border-color:var(--uf-ok)}
ui-fillin .uf-blank.is-bad{background:transparent;color:var(--uf-bad);border-color:var(--uf-bad)}
ui-fillin .uf-blank:disabled{cursor:default}
ui-fillin .uf-blank:focus-visible,ui-fillin .uf-btn:focus-visible,ui-fillin .uf-opt:focus-visible{outline:2px solid var(--uf-accent);outline-offset:2px}

ui-fillin .uf-blank.uf-tblank{cursor:text}
ui-fillin .uf-blank.uf-tblank:focus-within{box-shadow:inset 0 0 0 1px var(--uf-blank)}
ui-fillin .uf-tfield{appearance:none;background:transparent;border:0;outline:0;color:inherit;font:inherit;padding:0;min-width:3ch;text-align:inherit}
ui-fillin .uf-tfield:disabled{color:inherit;opacity:1;-webkit-text-fill-color:currentColor}
ui-fillin .uf-blank.uf-tblank .uf-hint-ans{margin-left:6px;font-weight:400;opacity:0.85}
ui-fillin .uf-blank.uf-has-hint{white-space:normal;max-width:none;vertical-align:text-bottom}

ui-fillin .uf-menu{position:fixed;z-index:1000;display:flex;flex-direction:column;gap:2px;box-sizing:border-box;min-width:9rem;
  max-width:min(var(--uf-menu-max-width),calc(100vw - 16px));max-height:var(--uf-menu-max-height);overflow:auto;padding:var(--uf-menu-padding);
  background:var(--uf-menu);color:var(--uf-text);border:1px solid var(--uf-accent);border-radius:var(--uf-radius);font:var(--uf-font-size)/var(--uf-line-height) var(--uf-sans)}
ui-fillin .uf-menu[hidden]{display:none}
ui-fillin .uf-hint{padding:0 10px;color:var(--uf-accent)}
ui-fillin .uf-opt{display:flex;align-items:baseline;gap:10px;width:100%;box-sizing:border-box;padding:var(--uf-option-padding);
  appearance:none;background:transparent;color:var(--uf-text);border:0;border-radius:4px;font:inherit;text-align:left;cursor:pointer}
ui-fillin .uf-opt .uf-key{flex:none;font-weight:700;color:var(--uf-accent)}
ui-fillin .uf-opt.is-on{color:var(--uf-accent);box-shadow:inset 0 0 0 1px var(--uf-accent)}
ui-fillin .uf-opt.is-on::after{content:"✓";margin-left:auto;font-weight:700}
ui-fillin .uf-opt:hover,ui-fillin .uf-opt.is-on:hover{background:var(--uf-hover);color:var(--uf-bg)}
ui-fillin .uf-opt:hover .uf-key{color:var(--uf-bg)}

ui-fillin ans-box{display:block;box-sizing:border-box;margin-top:0;padding:var(--uf-ans-padding);border-top:1px dashed var(--uf-line)}
ui-fillin ans-box[hidden]{display:none}
ui-fillin .uf-scroll{overflow-x:auto}
ui-fillin .uf-table{width:100%;border-collapse:collapse}
ui-fillin .uf-table th,ui-fillin .uf-table td{min-width:4.5rem;padding:4px 10px;line-height:var(--uf-line-height);border:1px solid var(--uf-line);text-align:center;vertical-align:middle}
ui-fillin .uf-table th{color:var(--uf-head);font-weight:700}
ui-fillin .uf-table td.is-ok{background:var(--uf-ok);color:var(--uf-bg)}
ui-fillin .uf-table td.is-bad{background:var(--uf-bad);color:var(--uf-bg)}
ui-fillin .uf-table .uf-mark{margin-left:6px;font-weight:700}
ui-fillin .uf-bar{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
ui-fillin .uf-btn{appearance:none;padding:var(--uf-btn-padding);border:1px solid var(--uf-btn);border-radius:var(--uf-btn-radius);background:transparent;color:var(--uf-text);font-family:var(--uf-sans);font-size:var(--uf-btn-font-size);cursor:pointer}
ui-fillin .uf-btn.is-primary{background:var(--uf-btn);color:var(--uf-bg)}
ui-fillin .uf-btn.is-ghost{border-color:var(--uf-line)}
ui-fillin .uf-btn:disabled{cursor:default;background:transparent;color:var(--uf-line);border-color:var(--uf-line)}

ui-fillin .uf-alerts{margin-bottom:6px}
ui-fillin .uf-alerts:empty{display:none}
ui-fillin .uf-alert{margin:0;padding:6px 10px;border:1px solid var(--uf-alert);border-radius:var(--uf-radius);background:var(--uf-alert);color:var(--uf-bg);font:inherit}
ui-fillin .uf-btn,ui-fillin .uf-opt{line-height:var(--uf-line-height)}
ui-fillin .uf-alert.is-bad{background:var(--uf-bad);border-color:var(--uf-bad);color:var(--uf-bg)}

ui-fillin .uf-notes{display:flex;flex-direction:column;gap:6px;margin:6px 0 10px 0;font-family:var(--uf-sans);font-size:calc(var(--uf-font-size) * 0.9);line-height:1.5}
ui-fillin .uf-notes:not(:has(.uf-note:not([hidden]))){display:none}
ui-fillin .uf-note{padding:6px 10px;border-left:3px solid var(--uf-accent);background:var(--uf-c-bg-alternative);border-radius:0 var(--uf-radius) var(--uf-radius) 0}
ui-fillin .uf-note[hidden]{display:none}
ui-fillin .uf-note-label{font-weight:700;margin-right:8px;color:var(--uf-accent)}
ui-fillin .uf-note-body{display:inline}
ui-fillin .uf-note-body > :first-child{margin-top:0}
ui-fillin .uf-note-body > :last-child{margin-bottom:0}
ui-fillin .uf-note-extra{border-left-color:var(--uf-c-quiet)}
ui-fillin .uf-note-extra .uf-note-label{color:var(--uf-c-quiet)}

/* ── mode="square" 與 mode="step"：選項直接攤開作答 ── */
ui-fillin .uf-off{display:none !important}
ui-fillin .uf-line{margin:0 0 6px}
ui-fillin[data-uf-mode] .uf-blank{min-width:5rem;justify-content:center}
ui-fillin[data-uf-mode] .uf-blank.is-current{box-shadow:0 0 0 3px var(--uf-bg),0 0 0 5px var(--uf-c-vanilla)}
ui-fillin .uf-boards{display:flex;flex-direction:column;gap:12px;margin:10px 0 19px;white-space:normal}
ui-fillin .uf-board{box-sizing:border-box;min-width:0;font-family:var(--uf-sans);font-size:var(--uf-font-size);line-height:var(--uf-line-height)}
ui-fillin .uf-bhead{display:flex;align-items:center;gap:10px;margin:0 0 8px;min-height:29px}
ui-fillin .uf-bno{display:inline-flex;align-items:center;justify-content:center;min-width:29px;height:29px;box-sizing:border-box;padding:0 8px;border-radius:15px;background:var(--uf-c-bg-alternative);color:var(--uf-c-vanilla);font-weight:700}
ui-fillin .uf-bhint{color:var(--uf-c-gray);font-size:0.9rem}
ui-fillin .uf-bres{margin-left:auto;font-weight:700}
ui-fillin .uf-board.is-ok .uf-bres{color:var(--uf-ok)}
ui-fillin .uf-board.is-bad .uf-bres{color:var(--uf-bad)}
ui-fillin .uf-field{position:relative;display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,11rem),1fr))}
ui-fillin .uf-art{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none}
ui-fillin .uf-choice{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;box-sizing:border-box;min-width:0;margin:0;
  appearance:none;border:2px solid var(--uf-c);font:inherit;color:var(--uf-bg);background:var(--uf-c);text-align:center;cursor:pointer}
ui-fillin .uf-choice .uf-text{max-width:100%;overflow-wrap:anywhere;font-weight:700}
ui-fillin .uf-choice .uf-key{flex:none;font-size:0.9rem;font-weight:700}
ui-fillin .uf-choice .uf-flag{max-width:100%;font-size:0.8rem;font-weight:700}
ui-fillin .uf-choice .uf-flag:empty{display:none}
ui-fillin .uf-choice:disabled{cursor:default}
ui-fillin .uf-choice.is-ok{--uf-c:var(--uf-ok) !important}
ui-fillin .uf-choice.is-bad{--uf-c:var(--uf-bad) !important}
ui-fillin .uf-choice.is-answer{--uf-c:var(--uf-ok) !important;border-style:dashed}

/* 預設：並排方塊 */
ui-fillin .uf-sc-block .uf-choice{min-height:8rem;padding:19px 16px;border-radius:13px;font-size:calc(var(--uf-font-size) * 1.15);transition:transform .2s,background-color .2s,color .2s}
ui-fillin .uf-sc-block .uf-key{position:absolute;left:12px;top:9px}
ui-fillin .uf-sc-block .uf-choice:not(:disabled):hover{transform:translateY(-5px)}
ui-fillin .uf-sc-block.has-pick .uf-choice:not(.is-on):not(.is-answer){background:var(--uf-c-bg-alternative);color:var(--uf-c)}
ui-fillin .uf-sc-block .uf-choice.is-on{transform:translateY(-5px);box-shadow:0 0 0 3px var(--uf-bg),0 0 0 6px var(--uf-c)}
ui-fillin .uf-sc-block .uf-choice.is-answer{background:var(--uf-bg);color:var(--uf-ok)}
ui-fillin .uf-sc-block.is-graded .uf-choice:not(.is-on):not(.is-answer){--uf-c:var(--uf-c-gray) !important;border-color:var(--uf-c-bg-alternative)}

/* scene="line"：路線 */
ui-fillin .uf-sc-line .uf-field{grid-template-columns:repeat(var(--uf-n),minmax(0,1fr));padding:79px 0 6px}
ui-fillin .uf-sc-line .uf-field.is-tall{grid-template-columns:minmax(0,1fr);padding:57px 0 6px 56px}
ui-fillin .uf-sc-line .uf-choice{min-height:5rem;padding:12px 16px;border-radius:30px;background:var(--uf-bg);color:var(--uf-c-vanilla);border-width:3px;transition:background-color .2s,color .2s,transform .2s}
ui-fillin .uf-sc-line .uf-key{color:var(--uf-c)}
ui-fillin .uf-sc-line .uf-choice:not(:disabled):hover{transform:translateY(3px)}
ui-fillin .uf-sc-line .uf-choice.is-on{background:var(--uf-c);color:var(--uf-bg)}
ui-fillin .uf-sc-line .uf-choice.is-on .uf-key{color:var(--uf-bg)}
ui-fillin .uf-sc-line .uf-choice.is-answer .uf-flag{color:var(--uf-ok)}
ui-fillin .uf-sc-line.is-graded .uf-choice:not(.is-on):not(.is-answer){--uf-c:var(--uf-c-gray) !important;color:var(--uf-c-gray)}
ui-fillin .uf-rail-main{stroke:var(--uf-c-bg-alternative);stroke-width:8;fill:none}
ui-fillin .uf-ties{stroke:var(--uf-c-gray);stroke-width:2;fill:none}
ui-fillin .uf-branch{stroke:var(--uf-c-bg-alternative);stroke-width:5;fill:none;stroke-linecap:round}
ui-fillin .uf-branch.is-on{stroke:var(--uf-b);stroke-width:8;stroke-dasharray:100;animation:uf-draw .5s ease-out}
ui-fillin .uf-branch.is-answer{stroke:var(--uf-ok);stroke-dasharray:2 3}
ui-fillin .uf-node{fill:var(--uf-bg);stroke:var(--uf-c-vanilla);stroke-width:5;transition:fill .2s,stroke .2s}
ui-fillin .uf-node-no{fill:var(--uf-c-vanilla);font:700 0.9rem var(--uf-sans);text-anchor:middle;dominant-baseline:central}

/* scene="slide"：滑軌 */
ui-fillin .uf-sc-slide .uf-field{grid-template-columns:repeat(var(--uf-n),minmax(0,1fr));gap:0;padding:6px;border-radius:36px;background:var(--uf-c-bg-alternative)}
ui-fillin .uf-sc-slide .uf-field.is-tall{grid-template-columns:minmax(0,1fr);gap:3px}
ui-fillin .uf-sc-slide .uf-choice{min-height:5rem;padding:12px 29px 16px;border:0;border-radius:30px;background:transparent;color:var(--uf-c-vanilla);transition:color .2s}
ui-fillin .uf-sc-slide .uf-choice::after{content:"";position:absolute;left:50%;bottom:8px;width:23px;height:5px;margin-left:-12px;border-radius:3px;background:var(--uf-c);transition:transform .2s}
ui-fillin .uf-sc-slide .uf-choice:not(:disabled):hover::after{transform:scaleX(2)}
ui-fillin .uf-sc-slide .uf-key{color:var(--uf-c)}
ui-fillin .uf-thumb{position:absolute;left:0;top:0;z-index:0;display:none;box-sizing:border-box;border-radius:30px;background:var(--uf-t);
  transition:transform .35s cubic-bezier(.3,1.35,.6,1),width .25s,height .25s,background-color .2s}
ui-fillin .uf-thumb::before,ui-fillin .uf-thumb::after{content:"";position:absolute;top:50%;width:3px;height:19px;margin-top:-10px;background:var(--uf-bg);box-shadow:6px 0 0 var(--uf-bg)}
ui-fillin .uf-thumb::before{left:12px}
ui-fillin .uf-thumb::after{right:18px}
ui-fillin .uf-thumb.is-shown{display:block}
ui-fillin .uf-sc-slide .uf-choice.is-on,ui-fillin .uf-sc-slide .uf-choice.is-on .uf-key{color:var(--uf-bg)}
ui-fillin .uf-sc-slide .uf-choice.is-on::after{background:var(--uf-bg)}
ui-fillin .uf-sc-slide .uf-field.is-multi .uf-choice.is-on{background:var(--uf-c);box-shadow:inset 0 0 0 3px var(--uf-c-bg-alternative)}
ui-fillin .uf-sc-slide .uf-choice.is-answer{border:3px dashed var(--uf-ok);color:var(--uf-ok)}
ui-fillin .uf-sc-slide.is-graded .uf-choice:not(.is-on):not(.is-answer){--uf-c:var(--uf-c-gray) !important;color:var(--uf-c-gray)}

/* scene="orbit"：軌道 */
ui-fillin .uf-sc-orbit .uf-field{display:block;min-height:19rem}
ui-fillin .uf-sc-orbit .uf-choice{position:absolute;min-height:3.5rem;padding:10px 16px;border-radius:30px;background:var(--uf-bg);color:var(--uf-c-vanilla);border-width:3px;transition:background-color .2s,color .2s,transform .2s}
ui-fillin .uf-sc-orbit .uf-key{color:var(--uf-c)}
ui-fillin .uf-sc-orbit .uf-choice:not(:disabled):hover{transform:scale(1.06)}
ui-fillin .uf-sc-orbit .uf-choice.is-on{background:var(--uf-c);color:var(--uf-bg)}
ui-fillin .uf-sc-orbit .uf-choice.is-on .uf-key{color:var(--uf-bg)}
ui-fillin .uf-sc-orbit .uf-choice.is-answer .uf-flag{color:var(--uf-ok)}
ui-fillin .uf-sc-orbit.is-graded .uf-choice:not(.is-on):not(.is-answer){--uf-c:var(--uf-c-gray) !important;color:var(--uf-c-gray)}
ui-fillin .uf-sc-orbit .uf-field.is-tall{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,11rem),1fr));min-height:0;padding:196px 0 0}
ui-fillin .uf-sc-orbit .uf-field.is-tall .uf-choice{position:relative}
ui-fillin .uf-core{position:absolute;display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:125px;height:125px;margin:-63px 0 0 -63px;padding:10px;border-radius:50%;background:var(--uf-c-bg-alternative);color:var(--uf-c-vanilla);text-align:center;overflow:hidden}
ui-fillin .uf-core span{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;font-weight:700;font-size:1.1rem;line-height:1.3}
ui-fillin .uf-ring{fill:none;stroke:var(--uf-c-bg-alternative);stroke-width:9;cursor:pointer;pointer-events:stroke}
ui-fillin .uf-ring.is-picked{stroke:var(--uf-c-vanilla)}
ui-fillin .uf-ring.is-ok{stroke:var(--uf-ok)}
ui-fillin .uf-ring.is-bad{stroke:var(--uf-bad)}
ui-fillin .uf-ring.is-current{stroke-width:15}
ui-fillin .uf-dial{fill:none;stroke:var(--uf-c-gray);stroke-width:5;stroke-dasharray:2 9}
ui-fillin .uf-pointer{fill:none;stroke:var(--uf-p);stroke-width:5;stroke-linecap:round;stroke-dasharray:100;animation:uf-draw .3s ease-out}
ui-fillin .uf-pin{fill:var(--uf-p)}

/* scene="orbit-sm"：小軌道，沿用軌道的外觀，整體縮小，空間夠時多個空格左右並排 */
ui-fillin[data-uf-scene="orbit-sm"] .uf-boards{flex-direction:row;flex-wrap:wrap;align-items:flex-start;gap:10px 23px;margin:6px 0 10px}
ui-fillin[data-uf-scene="orbit-sm"] .uf-nav{max-width:25rem}
ui-fillin .uf-sm{flex:0 1 25rem;max-width:25rem;font-size:calc(var(--uf-font-size) * 0.85)}
ui-fillin .uf-sm .uf-bhead{min-height:23px;margin:0 0 3px;gap:8px}
ui-fillin .uf-sm .uf-bno{min-width:23px;height:23px;padding:0 6px;font-size:0.8rem}
ui-fillin .uf-sm .uf-field{min-height:0}
ui-fillin .uf-sm .uf-choice{flex-direction:row;flex-wrap:wrap;gap:0 5px;min-height:2.3rem;padding:3px 10px;border-width:2px;border-radius:19px;line-height:1.3}
ui-fillin .uf-sm .uf-choice .uf-key,ui-fillin .uf-sm .uf-choice .uf-flag{font-size:0.8rem}
ui-fillin .uf-sm .uf-field.is-tall{grid-template-columns:repeat(auto-fit,minmax(min(100%,8rem),1fr));gap:6px;padding:108px 0 0}
ui-fillin .uf-sm .uf-core{width:63px;height:63px;margin:-32px 0 0 -32px;padding:5px}
ui-fillin .uf-sm .uf-core span{-webkit-line-clamp:2;font-size:0.9rem}
ui-fillin .uf-sm .uf-ring{stroke-width:6}
ui-fillin .uf-sm .uf-ring.is-current{stroke-width:10}
ui-fillin .uf-sm .uf-dial{stroke-width:3}
ui-fillin .uf-sm .uf-pointer{stroke-width:3}

/* scene="ticket"：票券 */
ui-fillin .uf-sc-ticket .uf-field{grid-template-columns:repeat(auto-fit,minmax(min(100%,11rem),15rem));justify-content:center;gap:16px;padding:15px 0 16px}
ui-fillin .uf-sc-ticket .uf-choice{justify-content:space-between;gap:0;min-height:12rem;padding:0;border:0;border-radius:12px;background:var(--uf-c-bg-alternative);color:var(--uf-c-vanilla);transition:transform .25s cubic-bezier(.3,1.35,.6,1),background-color .2s,color .2s}
ui-fillin .uf-serial{align-self:stretch;display:flex;justify-content:space-between;padding:8px 13px;border-radius:12px 12px 0 0;background:var(--uf-c);color:var(--uf-bg);font-size:0.8rem;font-weight:700;letter-spacing:2px}
ui-fillin .uf-sc-ticket .uf-body{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;max-width:100%;box-sizing:border-box;padding:12px}
ui-fillin .uf-sc-ticket .uf-text{font-size:calc(var(--uf-font-size) * 1.2)}
ui-fillin .uf-stub{position:relative;align-self:stretch;display:block;padding:12px 16px 10px;border-top:3px dashed var(--uf-c-gray);border-radius:0 0 12px 12px;transform-origin:8% 0;transition:transform .35s}
ui-fillin .uf-stub::before,ui-fillin .uf-stub::after{content:"";position:absolute;top:-12px;width:19px;height:19px;border-radius:50%;background:var(--uf-bg)}
ui-fillin .uf-stub::before{left:-10px}
ui-fillin .uf-stub::after{right:-10px}
ui-fillin .uf-bars{display:block;width:100%;height:23px;fill:var(--uf-c)}
ui-fillin .uf-sc-ticket .uf-choice:not(:disabled):hover{transform:translateY(-5px)}
ui-fillin .uf-sc-ticket .uf-choice.is-on{transform:translateY(-13px);background:var(--uf-c);color:var(--uf-bg)}
ui-fillin .uf-sc-ticket .uf-choice.is-on .uf-serial{border-bottom:2px solid var(--uf-bg)}
ui-fillin .uf-sc-ticket .uf-choice.is-on .uf-bars{fill:var(--uf-bg)}
ui-fillin .uf-sc-ticket .uf-choice.is-on .uf-stub{border-top-color:var(--uf-bg)}
ui-fillin .uf-sc-ticket.is-graded .uf-choice.is-on .uf-stub{transform:translateY(12px) rotate(6deg);background:var(--uf-c)}
ui-fillin .uf-sc-ticket .uf-choice.is-on .uf-flag:not(:empty){padding:2px 12px;border:3px double var(--uf-bg);border-radius:6px;transform:rotate(-8deg);animation:uf-stamp .3s ease-out}
ui-fillin .uf-sc-ticket .uf-choice.is-answer{outline:3px dashed var(--uf-ok);outline-offset:3px}
ui-fillin .uf-sc-ticket .uf-choice.is-answer .uf-flag{color:var(--uf-ok)}
ui-fillin .uf-sc-ticket.is-graded .uf-choice:not(.is-on):not(.is-answer){--uf-c:var(--uf-c-gray) !important;color:var(--uf-c-gray)}

/* scene="proof"：校樣 */
ui-fillin[data-uf-scene="proof"] main-box{font-size:calc(var(--uf-font-size) * 1.35)}
ui-fillin[data-uf-scene="proof"] .uf-blank{border:0;border-bottom:3px dotted var(--uf-c-gray);border-radius:0;background:transparent;color:var(--uf-picked);
  font-family:"Segoe Print","Bradley Hand","Comic Sans MS","DFKai-SB","BiauKai",cursive;font-size:calc(var(--uf-font-size) * 1.3)}
ui-fillin[data-uf-scene="proof"] .uf-blank.is-picked{color:var(--uf-picked)}
ui-fillin[data-uf-scene="proof"] .uf-blank.is-picked .uf-val::before{content:"‸";margin-right:6px;color:var(--uf-c-shell)}
ui-fillin[data-uf-scene="proof"] .uf-blank.is-ok{color:var(--uf-ok)}
ui-fillin[data-uf-scene="proof"] .uf-blank.is-ok .uf-val{text-decoration:underline double var(--uf-ok);text-underline-offset:6px}
ui-fillin[data-uf-scene="proof"] .uf-blank.is-bad{color:var(--uf-bad)}
ui-fillin[data-uf-scene="proof"] .uf-blank.is-bad .uf-val{text-decoration:line-through wavy var(--uf-bad)}
ui-fillin .uf-sc-proof{display:grid;grid-template-columns:79px minmax(0,1fr);align-items:stretch;border-top:1px solid var(--uf-c-bg-alternative);border-bottom:1px solid var(--uf-c-bg-alternative)}
ui-fillin .uf-sc-proof .uf-bhead{flex-direction:column;justify-content:center;gap:6px;margin:0;padding:12px 6px;border-right:3px double var(--uf-m)}
ui-fillin .uf-sc-proof .uf-bno{height:auto;padding:0;background:transparent;border-bottom:2px solid var(--uf-c-shell);border-radius:0;color:var(--uf-c-shell);font:2.5rem/1.2 var(--uf-serif)}
ui-fillin .uf-sc-proof .uf-bhint{font-size:0.8rem}
ui-fillin .uf-sc-proof .uf-bres{margin:0;font-family:var(--uf-serif)}
ui-fillin .uf-sc-proof.is-graded .uf-bres{padding:2px 8px;border:3px double currentColor;border-radius:5px;transform:rotate(-9deg);animation:uf-stamp .3s ease-out}
ui-fillin .uf-sc-proof .uf-field{display:flex;flex-wrap:wrap;align-items:center;gap:12px 36px;padding:19px 23px}
ui-fillin .uf-sc-proof .uf-choice{flex-direction:row;flex-wrap:wrap;max-width:100%;padding:9px 19px;border:0;background:transparent;color:var(--uf-c-vanilla);font-family:var(--uf-serif);font-size:calc(var(--uf-font-size) * 1.3)}
ui-fillin .uf-sc-proof .uf-text{font-weight:normal}
ui-fillin .uf-sc-proof .uf-key{align-self:flex-start;color:var(--uf-c);font-size:0.8rem}
ui-fillin .uf-sc-proof .uf-choice:not(:disabled):hover .uf-text{text-decoration:underline dotted var(--uf-c);text-underline-offset:6px}
ui-fillin .uf-loop{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none;display:none;fill:none;stroke:var(--uf-c);stroke-width:3;stroke-linecap:round;stroke-dasharray:100}
ui-fillin .uf-sc-proof .uf-choice.is-on .uf-loop,ui-fillin .uf-sc-proof .uf-choice.is-answer .uf-loop{display:block;animation:uf-draw .5s ease-out}
ui-fillin .uf-sc-proof .uf-choice.is-answer .uf-loop{stroke-dasharray:3 2;animation:none}
ui-fillin .uf-sc-proof .uf-choice.is-on .uf-flag,ui-fillin .uf-sc-proof .uf-choice.is-answer .uf-flag{color:var(--uf-c)}
ui-fillin .uf-sc-proof.is-graded .uf-choice:not(.is-on):not(.is-answer){--uf-c:var(--uf-c-gray) !important;color:var(--uf-c-gray)}

/* scene="radio"：調頻。圖形裡不放圓點與數字 */
ui-fillin .uf-sc-radio .uf-field{grid-template-columns:repeat(var(--uf-n),minmax(0,1fr));gap:8px;align-items:center;min-height:9rem;padding:33px 16px 39px;border-radius:12px;background:var(--uf-c-bg-alternative);
  cursor:ew-resize;touch-action:pan-y;user-select:none}
ui-fillin .uf-sc-radio .uf-field.is-tall{grid-template-columns:minmax(0,1fr);padding:16px 16px 16px 39px;cursor:ns-resize;touch-action:pan-x}
ui-fillin .uf-sc-radio .uf-field.is-multi,ui-fillin .uf-sc-radio.is-graded .uf-field{cursor:default}
ui-fillin .uf-sc-radio .uf-choice{justify-self:center;max-width:100%;min-height:3rem;padding:8px 16px;border-color:transparent;border-radius:9px;background:transparent;color:var(--uf-c-vanilla);transition:background-color .2s,color .2s}
ui-fillin .uf-sc-radio .uf-choice:not(:disabled):hover{color:var(--uf-c)}
ui-fillin .uf-sc-radio .uf-choice.is-on,ui-fillin .uf-sc-radio .uf-choice.is-on:not(:disabled):hover{border-color:var(--uf-c);background:var(--uf-c);color:var(--uf-bg)}
ui-fillin .uf-sc-radio .uf-choice.is-answer{border-color:var(--uf-ok);color:var(--uf-ok)}
ui-fillin .uf-sc-radio.is-graded .uf-choice:not(.is-on):not(.is-answer){color:var(--uf-c-gray)}
ui-fillin .uf-scale{fill:none;stroke:var(--uf-c-gray);stroke-width:2}
ui-fillin .uf-scale.is-major{stroke:var(--uf-c-shell);stroke-width:3}
ui-fillin .uf-needle{color:var(--uf-p,var(--uf-c-urgent));transition:transform .5s cubic-bezier(.3,1.2,.6,1)}
ui-fillin .uf-needle.is-drag{transition:none}
ui-fillin .uf-needle line{stroke:currentColor;stroke-width:5}
ui-fillin .uf-needle polygon{fill:currentColor;stroke:currentColor;stroke-width:3;stroke-linejoin:round}
ui-fillin .uf-deck{display:flex;flex-wrap:wrap;align-items:center;gap:16px 32px;margin:12px 0 0;padding:0 6px}
ui-fillin .uf-signal{display:flex;align-items:flex-end;gap:5px;height:39px}
ui-fillin .uf-signal i{width:9px;border-radius:2px;background:var(--uf-c-bg-alternative);transition:background-color .3s}
ui-fillin .uf-signal i.is-lit{background:var(--uf-ok)}
ui-fillin .uf-signal span{align-self:flex-end;margin-left:6px;color:var(--uf-c-gray);font-size:0.8rem;line-height:1}
ui-fillin .uf-knob{display:block;width:79px;height:79px}
ui-fillin .uf-knob .uf-knob-face{fill:var(--uf-c-bg-alternative);stroke:var(--uf-c-shell);stroke-width:2}
ui-fillin .uf-knob .uf-knob-grip{fill:none;stroke:var(--uf-c-shell);stroke-width:2}
ui-fillin .uf-knob .uf-knob-cap{fill:var(--uf-bg)}
ui-fillin .uf-knob .uf-knob-hand{stroke:var(--uf-c-yellow);stroke-width:5;stroke-linecap:round;transform-origin:39px 39px;transition:transform .5s cubic-bezier(.3,1.2,.6,1)}
ui-fillin .uf-presets{display:flex;flex-wrap:wrap;gap:9px;margin-left:auto;padding:0 0 5px}
ui-fillin .uf-preset{appearance:none;box-sizing:border-box;width:36px;height:52px;margin:0;padding:0;border:3px solid var(--uf-c-bg-alternative);border-radius:8px;background:var(--uf-c-bg-alternative);box-shadow:0 5px 0 var(--uf-c-gray);cursor:pointer}
ui-fillin .uf-preset::after{content:"";display:block;width:16px;height:3px;margin:0 auto;border-radius:2px;background:var(--uf-c-gray)}
ui-fillin .uf-preset.is-ok{border-color:var(--uf-ok);background:var(--uf-ok)}
ui-fillin .uf-preset.is-bad{border-color:var(--uf-bad);background:var(--uf-bad)}
ui-fillin .uf-preset.is-ok::after,ui-fillin .uf-preset.is-bad::after{background:var(--uf-bg)}
ui-fillin .uf-preset.is-current{border-color:var(--uf-c-vanilla);transform:translateY(5px);box-shadow:none}
ui-fillin[data-uf-scene="radio"] .uf-nav .uf-count{visibility:hidden}

/* step 模式：進度與換題 */
ui-fillin .uf-progress{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 12px;font-family:var(--uf-sans)}
ui-fillin .uf-progress button{appearance:none;box-sizing:border-box;margin:0;cursor:pointer;font:700 0.8rem/1.2 var(--uf-sans)}
ui-fillin .uf-pg-block button,ui-fillin .uf-pg-slide button,ui-fillin .uf-pg-proof button{border:0;background:var(--uf-c-bg-alternative);color:var(--uf-c-shell)}
ui-fillin .uf-pg-block button{flex:1;min-width:29px;padding:6px 0;border-radius:6px}
ui-fillin .uf-pg-slide{justify-content:center;gap:9px}
ui-fillin .uf-pg-slide button{width:13px;height:13px;padding:0;border-radius:8px;font-size:0;transition:width .25s}
ui-fillin .uf-pg-slide button.is-current{width:39px}
ui-fillin .uf-pg-proof button{width:33px;padding:8px 0 10px;border-radius:6px 6px 0 0;font-family:var(--uf-serif)}
ui-fillin .uf-pg-proof .uf-pageno{margin-left:auto;color:var(--uf-c-gray);font:0.9rem var(--uf-serif)}
ui-fillin .uf-progress button.is-current{background:var(--uf-c-vanilla);color:var(--uf-bg)}
ui-fillin .uf-progress button.is-ok{background:var(--uf-ok);color:var(--uf-bg)}
ui-fillin .uf-progress button.is-bad{background:var(--uf-bad);color:var(--uf-bg)}
ui-fillin .uf-pg-block button.is-current,ui-fillin .uf-pg-proof button.is-current{box-shadow:inset 0 -5px 0 var(--uf-c-yellow)}
ui-fillin .uf-pg-ticket{gap:8px}
ui-fillin .uf-pg-ticket button{position:relative;min-width:5rem;padding:9px 16px;border:2px dashed var(--uf-c-gray);border-radius:8px;background:var(--uf-bg);color:var(--uf-c-gray)}
ui-fillin .uf-pg-ticket button::before,ui-fillin .uf-pg-ticket button::after{content:"";position:absolute;top:50%;width:13px;height:13px;margin-top:-7px;border-radius:50%;background:var(--uf-bg)}
ui-fillin .uf-pg-ticket button::before{left:-8px}
ui-fillin .uf-pg-ticket button::after{right:-8px}
ui-fillin .uf-pg-ticket button.is-current{border-color:var(--uf-c-vanilla);border-style:solid;color:var(--uf-c-vanilla);background:var(--uf-bg)}
ui-fillin .uf-pg-ticket button.is-ok,ui-fillin .uf-pg-ticket button.is-bad{border-style:solid;border-color:var(--uf-bg);color:var(--uf-bg);transform:rotate(-3deg)}
ui-fillin .uf-pg-ticket button.is-ok{background:var(--uf-ok)}
ui-fillin .uf-pg-ticket button.is-bad{background:var(--uf-bad)}
ui-fillin .uf-pg-line{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:0;position:relative;padding:36px 0 0}
ui-fillin .uf-stop{position:relative;display:flex;justify-content:center}
ui-fillin .uf-stop i{position:absolute;left:50%;top:50%;width:100%;height:6px;margin-top:-3px;background:var(--uf-c-bg-alternative);transition:background-color .3s}
ui-fillin .uf-stop:last-of-type i{display:none}
ui-fillin .uf-stop i.is-ok{background:var(--uf-ok)}
ui-fillin .uf-stop i.is-bad{background:var(--uf-bad)}
ui-fillin .uf-pg-line button{position:relative;z-index:1;width:29px;height:29px;padding:0;border:3px solid var(--uf-c-gray);border-radius:50%;background:var(--uf-bg);color:var(--uf-c-shell)}
ui-fillin .uf-pg-line button.is-current{border-color:var(--uf-c-vanilla);background:var(--uf-bg);color:var(--uf-c-vanilla);box-shadow:0 0 0 5px var(--uf-c-bg-alternative)}
ui-fillin .uf-pg-line button.is-ok,ui-fillin .uf-pg-line button.is-bad{border-color:var(--uf-bg);color:var(--uf-bg)}
ui-fillin .uf-pg-line button.is-ok{background:var(--uf-ok)}
ui-fillin .uf-pg-line button.is-bad{background:var(--uf-bad)}
ui-fillin .uf-train{position:absolute;top:0;width:59px;height:33px;margin-left:-30px;transition:left .8s cubic-bezier(.6,0,.3,1)}
ui-fillin .uf-nav{display:flex;align-items:center;gap:8px;margin:0 0 10px;font-family:var(--uf-sans)}
ui-fillin .uf-nav .uf-count{flex:1;text-align:center;color:var(--uf-c-gray);font-size:0.9rem}
ui-fillin .uf-nav .uf-btn[hidden]{display:none}
ui-fillin .uf-enter{animation:uf-enter .35s cubic-bezier(.2,.8,.3,1)}
@keyframes uf-enter{from{transform:translateX(39px)}to{transform:none}}
@keyframes uf-draw{from{stroke-dashoffset:100}to{stroke-dashoffset:0}}
@keyframes uf-stamp{from{transform:scale(1.9) rotate(-19deg)}}
`;
  const styleEl = document.createElement('style');
  styleEl.id = 'ui-fillin-style';
  styleEl.textContent = CSS;
  document.head.appendChild(styleEl);

  const PADS = ['root', 'main', 'blank', 'menu', 'option', 'ans', 'btn'];
  // 可設定色彩的部位：屬性名稱為「部位-color」，例如 accent-color="blue"
  const COLORS = ['bg', 'text', 'accent', 'ok', 'bad', 'blank', 'picked', 'menu', 'hover', 'head', 'btn', 'alert'];
  const LABELS = {
    'label-correct': '正確',
    'label-incorrect': '錯誤',
    'label-unanswered': '未作答',
    'label-multi-hint': '可複選',
    'label-submit': '提交答案',
    'label-reset': '重做',
    'label-submitted': '已批改，請查看每題的對錯。',
    'label-no-source': '找不到題目來源區塊，請檢查 main-box 的 source 屬性。',
    'label-no-blanks': '題幹中沒有可用的空格，選擇題格式為 {*正確答案|選項二|選項三}，輸入題格式為 {答案1|答案2}。',
    'label-correct-answer-prefix': '正確答案：',
    'label-no-bank': '找不到題庫，請檢查 bank 屬性，並確認頁面已載入 ui-bank.js。',
    'label-explain': '解析',
    'label-extra': '補充',
    'label-answer': '正確答案',
    'label-check': '確定',
    'label-prev': '上一題',
    'label-next': '下一題',
    'label-step': '第 {no} 題，共 {total} 題',
    'label-score': '作答完成，答對 {score} 題，共 {total} 題。'
  };
  const CJK_SEQ = '甲乙丙丁戊己庚辛壬癸';
  // square、step 模式的自動配色：紅與綠保留給答錯、答對
  const AUTO_THEME = ['blue', 'yellow', 'pink', 'violet', 'key', 'playful', 'brave', 'salmon'];
  const SCENES = ['line', 'slide', 'orbit', 'orbit-sm', 'ticket', 'proof', 'radio'];
  const AUTO_NEXT_MS = 1200;
  const BLOCK_SEL = 'li,p,h1,h2,h3,h4,h5,h6,dd,dt,div,blockquote,figcaption,section,article,table,ul,ol';
  const TRAIN_SVG = '<rect x="3" y="3" width="53" height="21" rx="9" fill="#DBEDD8"/><path d="M39 3h8q9 0 9 12v3h-17z" fill="#5DBAE8"/>' +
    '<rect x="9" y="8" width="8" height="8" rx="2" fill="#0C0D0C"/><rect x="21" y="8" width="8" height="8" rx="2" fill="#0C0D0C"/>' +
    '<rect x="3" y="18" width="53" height="3" fill="#E3D322"/><circle cx="15" cy="26" r="5" fill="#86877F"/><circle cx="39" cy="26" r="5" fill="#86877F"/>';

  const svgEl = (tag, attrs, parent) => {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs || {}).forEach((k) => n.setAttribute(k, attrs[k]));
    if (parent) parent.appendChild(n);
    return n;
  };

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  function hexToRgb(hex) {
    let h = String(hex).replace('#', '');
    if (h.length === 3 || h.length === 4) h = h.slice(0, 3).split('').map((c) => c + c).join('');
    h = h.slice(0, 6);
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  // 品牌色名稱解析：支援「blue」或「blue/0.9」（斜線後為透明度，低於 0.78 自動提高到 0.78）
  function resolveBrand(v) {
    if (v == null) return null;
    const m = /^\s*([a-z][a-z-]*)\s*(?:\/\s*(\d*\.?\d+)\s*)?$/i.exec(String(v));
    if (!m) return null;
    let key = m[1].toLowerCase();
    key = BRAND_ALIAS[key] || key;
    const hex = BRAND[key];
    if (!hex) return null;
    let a = m[2] != null ? parseFloat(m[2]) : null;
    if (a != null) a = Math.min(1, Math.max(MIN_ALPHA, a));
    return { name: key, hex, rgb: hexToRgb(hex), alpha: a };
  }

  // padding 屬性值：只接受 px 或純數字，最多四個值
  function normPad(v) {
    if (v == null) return null;
    const t = String(v).trim().split(/\s+/);
    if (!t[0] || t.length > 4) return null;
    const out = [];
    for (const x of t) {
      const m = /^(\d+(?:\.\d+)?)(px)?$/.exec(x);
      if (!m) return null;
      out.push(m[1] + 'px');
    }
    return out.join(' ');
  }

  // font-size 屬性值：純數字或 rem，一律換算成 rem
  function normFont(v) {
    if (v == null) return null;
    const m = /^\s*(\d+(?:\.\d+)?)(rem)?\s*$/.exec(String(v));
    return m && parseFloat(m[1]) > 0 ? m[1] + 'rem' : null;
  }

  // line-height 屬性值：純數字，限制 <=1.5（符合排版規範）
  function normLH(v) {
    if (v == null) return null;
    const m = /^\s*(\d+(?:\.\d+)?)\s*$/.exec(String(v));
    if (!m) return null;
    const n = parseFloat(m[1]);
    if (!(n > 0)) return null;
    return String(Math.min(n, 1.5));
  }

  // 寬度/高度屬性值：rem、vh 或純數字（視為 rem）
  function normLen(v, unit) {
    if (v == null) return null;
    const m = /^\s*(\d+(?:\.\d+)?)(rem|vh|px)?\s*$/.exec(String(v));
    if (!m) return null;
    return m[1] + (m[2] || unit);
  }

  // 色彩屬性值：品牌色名稱優先，其次才是 rgba / hex / hsl / CSS 色名
  // 注意：pink、red 等與 CSS 內建色名重複時，一律採用品牌色
  function normColor(v) {
    if (v == null) return null;
    const s = String(v).trim();
    if (!s) return null;
    const b = resolveBrand(s);
    if (b) return b.alpha == null ? b.hex : `rgba(${b.rgb.join(',')},${b.alpha})`;
    const rgbaM = /^rgba?\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(s);
    if (rgbaM) {
      const a = rgbaM[1] != null ? parseFloat(rgbaM[1]) : 1;
      return a < MIN_ALPHA ? null : s;
    }
    if (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(s)) return s;
    if (/^hsla?\(/i.test(s)) return s;
    if (/^[a-z]+$/i.test(s)) return s;
    return null;
  }

  // 選項代號：alpha=A/B/C、digit=1/2/3、cjk=甲/乙/丙
  function optionKey(style, i) {
    if (style === 'digit') return String(i + 1);
    if (style === 'cjk') return CJK_SEQ[i] || String(i + 1);
    return String.fromCharCode(65 + (i % 26));
  }

  // 洗牌（Fisher-Yates），優先使用 crypto 亂數
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      let j;
      if (window.crypto && window.crypto.getRandomValues) {
        const u = new Uint32Array(1);
        window.crypto.getRandomValues(u);
        j = u[0] % (i + 1);
      } else {
        j = Math.floor(Math.random() * (i + 1));
      }
      const t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }

  function parseBody(body) {
    const items = [];
    let cur = [];
    for (let i = 0; i < body.length; i++) {
      const c = body[i];
      if (c === '\\' && i + 1 < body.length) {
        cur.push([body[++i], true]);
      } else if (c === '|') {
        items.push(cur);
        cur = [];
      } else {
        cur.push([c, false]);
      }
    }
    items.push(cur);
    const isWs = (x) => !x[1] && /\s/.test(x[0]);
    const opts = [];
    for (const it of items) {
      let a = 0;
      let b = it.length;
      while (a < b && isWs(it[a])) a++;
      while (b > a && isWs(it[b - 1])) b--;
      let ok = false;
      if (a < b && !it[a][1] && it[a][0] === '*') {
        ok = true;
        a++;
        while (a < b && isWs(it[a])) a++;
      }
      const text = it.slice(a, b).map((x) => x[0]).join('');
      if (text) opts.push({ text, ok });
    }
    return opts;
  }

  function parseTextAnswers(body) {
    const items = [];
    let cur = [];
    for (let i = 0; i < body.length; i++) {
      const c = body[i];
      if (c === '\\' && i + 1 < body.length) {
        cur.push(body[++i]);
      } else if (c === '|') {
        items.push(cur);
        cur = [];
      } else {
        cur.push(c);
      }
    }
    items.push(cur);
    return items
      .map((chars) => squash(chars.join('')))
      .filter((s) => s.length > 0);
  }

  // 作答比對前整理空白：頭尾去掉，中間連續空白（含全形空白、Tab）合併成一個
  function squash(s) {
    return String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  }

  function fullWidthToHalf(s) {
    return s.replace(/[！-～]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
      .replace(/　/g, ' ');
  }

  const BLOCK_SRC = '\\{((?:\\\\[\\s\\S]|[^{}\\\\])*)\\}';

  class MainBox extends HTMLElement {}
  class AnsBox extends HTMLElement {}

  class UiFillin extends HTMLElement {
    static get observedAttributes() {
      return ['font-size', 'line-height', 'blank-max-width', 'menu-max-width', 'menu-max-height', 'border-width', 'radius', 'btn-font-size', 'btn-radius']
        .concat(PADS.map((p) => p + '-padding'))
        .concat(COLORS.map((c) => c + '-color'))
        .concat(['line-color', 'line-alpha', 'scene', 'theme']);
    }

    // 品牌色票（唯讀副本），例如 customElements.get('ui-fillin').brand.blue
    static get brand() {
      return Object.assign({}, BRAND);
    }

    // 可設定色彩的部位清單
    static get colorParts() {
      return COLORS.concat(['line']);
    }

    // 把品牌色名稱轉成 CSS 色值，無法辨識時回傳 null
    static resolveColor(v) {
      return normColor(v);
    }

    constructor() {
      super();
      this._qs = [];
      this._cells = [];
      this._done = false;
      this._ready = false;
      this._openQ = null;
      this._srcFrag = null; // 原始（未挖空）內容的備份，供 reshuffle-on-reset 重建用
      this._onDown = (e) => {
        if (!this._openQ) return;
        const t = e.target;
        if (this._menu.contains(t)) return;
        if (t.closest && t.closest('.uf-blank') && this.contains(t)) return;
        this.closeMenu();
      };
      this._onKey = (e) => {
        if (e.key === 'Escape') this.closeMenu();
      };
      this._onPlace = () => this._place();
    }

    _lab(name) {
      const v = this.getAttribute(name);
      return v != null && v !== '' ? v : LABELS[name];
    }

    _warnColor(name, v) {
      if (v != null && String(v).trim() !== '' && window.console) {
        console.warn(`[ui-fillin] ${name}="${v}" 無法辨識，已改用預設色。可用的品牌色：${Object.keys(BRAND).join(', ')}`);
      }
    }

    attributeChangedCallback(name) {
      if (name === 'scene' || name === 'theme') {
        if (this._ready && this._board && this._qs.length) {
          this._mountBoards();
        }
        return;
      }
      if (name === 'font-size') {
        const f = normFont(this.getAttribute(name));
        this.style.setProperty('--uf-font-size', f || '1.125rem');
        return;
      }
      if (name === 'line-height') {
        const v = normLH(this.getAttribute(name));
        this.style.setProperty('--uf-line-height', v || '1.4');
        return;
      }
      if (name === 'blank-max-width') {
        const v = normLen(this.getAttribute(name), 'rem');
        this.style.setProperty('--uf-blank-max-width', v || '20rem');
        return;
      }
      if (name === 'menu-max-width') {
        const v = normLen(this.getAttribute(name), 'rem');
        this.style.setProperty('--uf-menu-max-width', v || '24rem');
        return;
      }
      if (name === 'menu-max-height') {
        const v = normLen(this.getAttribute(name), 'vh');
        this.style.setProperty('--uf-menu-max-height', v || '60vh');
        return;
      }
      if (name === 'border-width') {
        const v = normLen(this.getAttribute(name), 'px');
        this.style.setProperty('--uf-border-width', v || '2px');
        return;
      }
      if (name === 'radius') {
        const v = normLen(this.getAttribute(name), 'px');
        this.style.setProperty('--uf-radius', v || '6px');
        return;
      }
      if (name === 'btn-font-size') {
        const f = normFont(this.getAttribute(name));
        if (f) this.style.setProperty('--uf-btn-font-size', f);
        else this.style.removeProperty('--uf-btn-font-size');
        return;
      }
      if (name === 'btn-radius') {
        const v = normLen(this.getAttribute(name), 'px');
        if (v) this.style.setProperty('--uf-btn-radius', v);
        else this.style.removeProperty('--uf-btn-radius');
        return;
      }
      if (name === 'line-color') {
        // 接受「r,g,b」、品牌色名稱（可帶 /透明度）或 hex
        const v = this.getAttribute(name);
        let rgb = null;
        let a = null;
        const m = v && /^\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*$/.exec(v);
        if (m) {
          rgb = [m[1], m[2], m[3]];
        } else if (v) {
          const b = resolveBrand(v);
          if (b) {
            rgb = b.rgb;
            a = b.alpha;
          } else if (/^\s*#([0-9a-f]{3}|[0-9a-f]{6})\s*$/i.test(v)) {
            rgb = hexToRgb(v.trim());
          } else {
            this._warnColor(name, v);
          }
        }
        this.style.setProperty('--uf-line-rgb', rgb ? rgb.join(',') : '198,199,189');
        // 名稱內帶的透明度只在沒有另外設定 line-alpha 時生效
        if (!this.hasAttribute('line-alpha')) {
          if (a != null) this.style.setProperty('--uf-line-a', String(a));
          else this.style.removeProperty('--uf-line-a');
        }
        return;
      }
      if (name === 'line-alpha') {
        const a = parseFloat(this.getAttribute(name));
        this.style.setProperty('--uf-line-a', (a >= MIN_ALPHA ? Math.min(a, 1) : MIN_ALPHA));
        return;
      }
      if (name.endsWith('-color')) {
        const key = name.replace('-color', '');
        if (COLORS.includes(key)) {
          const raw = this.getAttribute(name);
          const v = normColor(raw);
          if (v) this.style.setProperty('--uf-' + key, v);
          else {
            this.style.removeProperty('--uf-' + key);
            this._warnColor(name, raw);
          }
        }
        return;
      }
      const key = name.replace('-padding', '');
      const v = normPad(this.getAttribute(name));
      if (v) this.style.setProperty('--uf-' + key + '-padding', v);
      else this.style.removeProperty('--uf-' + key + '-padding');
    }

    connectedCallback() {
      document.addEventListener('pointerdown', this._onDown, true);
      document.addEventListener('keydown', this._onKey);
      window.addEventListener('resize', this._onPlace);
      window.addEventListener('scroll', this._onPlace, true);
      if (this._ro) this._qs.forEach((q) => { if (q.field) this._ro.observe(q.field); });
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => this._init(), { once: true });
      } else {
        this._init();
      }
    }

    disconnectedCallback() {
      document.removeEventListener('pointerdown', this._onDown, true);
      document.removeEventListener('keydown', this._onKey);
      window.removeEventListener('resize', this._onPlace);
      window.removeEventListener('scroll', this._onPlace, true);
      clearTimeout(this._nextTimer);
      if (this._ro) this._ro.disconnect();
      this.closeMenu();
    }

    _init() {
      if (this._ready || !this.isConnected) return;
      this._ready = true;

      this._alerts = el('div', 'uf-alerts');
      this.insertBefore(this._alerts, this.firstChild);
      this._menu = el('div', 'uf-menu');
      this._menu.hidden = true;
      this.appendChild(this._menu);

      this._main = this.querySelector('main-box');
      this._bankId = String(this.getAttribute('bank') || '').trim();
      if (!this._main && this._bankId) {
        this._main = document.createElement('main-box');
        this.insertBefore(this._main, this.querySelector('ans-box') || this._menu);
      }
      this._ans = this.querySelector('ans-box');
      if (!this._ans) {
        this._ans = document.createElement('ans-box');
        this.insertBefore(this._ans, this._menu);
      }
      // 布林屬性 hide-answer-table：隱藏文末的「全題總表」，僅保留提交／重做按鈕
      this._hideTable = this.hasAttribute('hide-answer-table');

      // mode="square"、mode="step"：選項直接攤開作答
      const mode = this.getAttribute('mode');
      this._stepMode = mode === 'step';
      this._board = this._stepMode || mode === 'square';
      this._step = 0;
      if (this._board) {
        this.setAttribute('data-uf-mode', mode);
        if (window.ResizeObserver) this._ro = new ResizeObserver(() => this._queue());
      }

      // bank 屬性：題目改由 ui-bank.js 的題庫產生
      if (this._bankId) {
        // ui-bank.js 可能比 ui-fillin.js 晚載入：整頁載入完畢前先等它
        const go = () => {
          if (!window.UiBank) {
            this._alert(this._lab('label-no-bank'), 'bad');
            return;
          }
          window.UiBank.ready(this._bankId).then((entry) => {
            this._bank = entry;
            this._srcEl = this._bankSource();
            this._start();
          }).catch(() => this._alert(this._lab('label-no-bank'), 'bad'));
        };
        if (window.UiBank || document.readyState === 'complete') go();
        else window.addEventListener('load', go, { once: true });
        return;
      }

      const sid = this._main && this._main.getAttribute('source');
      const src = sid ? document.getElementById(sid) : null;
      if (!src) {
        this._alert(this._lab('label-no-source'), 'bad');
        return;
      }
      this._srcEl = src;
      this._start();
    }

    _start() {
      this._build(true);
      if (!this._qs.length) {
        this._alert(this._lab('label-no-blanks'), 'bad');
        return;
      }
      this._renderAns();

      this._main.addEventListener('click', (e) => {
        if (this._board) {
          this._boardClick(e);
          return;
        }
        const b = e.target.closest('.uf-blank');
        if (!b || b.classList.contains('uf-tblank') || this._done) return;
        const q = this._qs[+b.dataset.k];
        if (this._openQ === q) this.closeMenu();
        else this._openMenu(q);
      });
      this._main.addEventListener('input', (e) => {
        const inp = e.target.closest('.uf-tfield');
        if (!inp) return;
        const wrap = inp.closest('.uf-blank');
        const q = this._qs[+wrap.dataset.k];
        q.value = inp.value;
        this._paintText(q);
        this._paintAns(q.no - 1);
        this.dispatchEvent(new CustomEvent('fillin-change', {
          bubbles: true,
          detail: { no: q.no, value: q.value }
        }));
      });
      this._menu.addEventListener('click', (e) => {
        const b = e.target.closest('.uf-opt');
        if (!b || !this._openQ) return;
        this._pick(this._openQ, +b.dataset.i, b);
      });
      this._ans.addEventListener('click', (e) => {
        const b = e.target.closest('[data-act]');
        if (!b) return;
        if (b.dataset.act === 'submit') this.submit();
        else this.reset();
      });
    }

    // 從題庫抽題，組成 ui-fillin 原本就看得懂的來源：每題一個 <li>，挖空處換成大括號語法
    _bankSource() {
      const B = window.UiBank;
      const textMode = this.getAttribute('mode') === 'text';
      const autoN = this.hasAttribute('auto-wrong') ? Math.max(0, parseInt(this.getAttribute('auto-wrong'), 10) || 0) : 2;
      const pool = B.select(this._bank.items, { tags: this.getAttribute('bank-tags'), level: this.getAttribute('bank-level') });
      this._bankPicked = B.select(this._bank.items, {
        tags: this.getAttribute('bank-tags'),
        level: this.getAttribute('bank-level'),
        pick: this.getAttribute('bank-pick'),
        group: this.getAttribute('bank-group'),
        need: (it) => B.hasBlank(it)
      });
      const skipped = this._bank.items.filter((it) => pool.includes(it) && !B.hasBlank(it));
      if (skipped.length) console.warn('[ui-fillin] 這些題目的題幹沒有 ___，不能做填充，已略過：' + skipped.map((it) => it.id).join('、'));

      const box = document.createElement('div');
      const ol = document.createElement('ol');
      this._itemMap = {};
      this._bankPicked.forEach((it) => {
        let body;
        if (textMode) {
          body = '{' + it.answers.map(B.escapeBrace).join('|') + '}';
        } else {
          const ans = it.answers[0];
          const wrong = it.wrong.length ? it.wrong.slice() : B.borrow(it, pool, autoN);
          if (!wrong.length) {
            console.warn('[ui-fillin] 題目「' + it.id + '」沒有干擾項，不能做選擇題，已略過。可加 <q-wrong>，或讓 auto-wrong 從其他題目借答案。');
            return;
          }
          body = '{' + B.shuffle([ans].concat(wrong)).map((o) => (o === ans ? '*' : '') + B.escapeBrace(o)).join('|') + '}';
        }
        const li = document.createElement('li');
        li.dataset.qid = it.id;
        li.innerHTML = it.prompt;
        const walker = document.createTreeWalker(li, NodeFilter.SHOW_TEXT);
        let node = null;
        while (walker.nextNode()) {
          if (B.BLANK_RE.test(walker.currentNode.nodeValue)) { node = walker.currentNode; break; }
        }
        if (!node) return;
        const m = B.BLANK_RE.exec(node.nodeValue);
        const after = node.splitText(m.index);
        after.nodeValue = after.nodeValue.slice(m[0].length);
        node.parentNode.insertBefore(document.createTextNode(body), after);
        if (B.BLANK_RE.test(li.textContent.replace(body, ''))) {
          console.warn('[ui-fillin] 題目「' + it.id + '」有多個 ___，只有第一個會挖空');
        }
        this._itemMap[it.id] = it;
        ol.appendChild(li);
      });
      box.appendChild(ol);
      return box;
    }

    // 題庫題目的解析與補充：挖空完成後才加進題目下方，避免裡面的大括號被當成空格
    _attachNotes() {
      if (!this._itemMap) return;
      const B = window.UiBank;
      this._main.querySelectorAll('li[data-qid]').forEach((li) => {
        const it = this._itemMap[li.dataset.qid];
        const blank = li.querySelector('.uf-blank');
        if (!it || !blank) return;
        const q = this._qs[+blank.dataset.k];
        q.qid = it.id;
        q.notes = [];
        const list = B.notes(it);
        if (!list.length) return;
        const wrap = el('div', 'uf-notes');
        list.forEach((n) => {
          const box = el('div', 'uf-note uf-note-' + n.kind);
          const body = el('div', 'uf-note-body');
          body.innerHTML = n.html;
          box.append(el('span', 'uf-note-label', this._lab(n.kind === 'explain' ? 'label-explain' : 'label-extra')), body);
          wrap.appendChild(box);
          q.notes.push({ note: n, el: box });
        });
        li.appendChild(wrap);
      });
      this._paintNotes();
    }

    _paintNotes() {
      if (!this._itemMap || !window.UiBank) return;
      this._qs.forEach((q) => {
        if (!q.notes) return;
        const graded = this._graded(q);
        const ok = graded ? this._judge(q) : false;
        q.notes.forEach((n) => { n.el.hidden = !window.UiBank.visible(n.note, graded, ok); });
      });
    }

    _build(first) {
      const base = first ? this._srcEl : this._srcFrag;
      const frag = document.createDocumentFragment();
      Array.from(base.childNodes).forEach((n) => frag.appendChild(n.cloneNode(true)));
      if (first) {
        this._srcFrag = frag.cloneNode(true); // 備份：挖空前、洗牌前的原稿
      }
      // 布林屬性 random：來源內的清單項目（li）隨機換序，題號之後依新順序自動編
      if (this.hasAttribute('random')) {
        frag.querySelectorAll('ul,ol').forEach((list) => {
          const lis = Array.from(list.children).filter((c) => c.tagName === 'LI');
          shuffle(lis).forEach((li) => list.appendChild(li));
        });
      }
      const walker = document.createTreeWalker(frag, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);

      // 元件層級屬性 mode="text" 切換成「文字輸入比對」模式；預設 mode="choice"（選擇題）
      const textMode = this.getAttribute('mode') === 'text';

      this._qs = [];
      nodes.forEach((node) => {
        const s = node.nodeValue;
        if (s.indexOf('{') < 0) return;
        const re = new RegExp(BLOCK_SRC, 'g');
        const out = document.createDocumentFragment();
        let last = 0;
        let hit = false;
        let m;
        while ((m = re.exec(s))) {
          let made = null;
          if (textMode) {
            const answers = parseTextAnswers(m[1]);
            if (answers.length < 1) continue;
            made = this._makeTextBlank(answers);
          } else {
            const opts = parseBody(m[1]);
            if (opts.length < 2) continue;
            made = this._makeBlank(opts);
          }
          hit = true;
          if (m.index > last) out.appendChild(document.createTextNode(s.slice(last, m.index)));
          out.appendChild(made);
          last = re.lastIndex;
        }
        if (!hit) return;
        if (last < s.length) out.appendChild(document.createTextNode(s.slice(last)));
        node.parentNode.replaceChild(out, node);
      });

      this._main.textContent = '';
      this._main.appendChild(frag);
      if (first) {
        this._srcEl.textContent = '';
        this._srcEl.hidden = true;
      }
      this._attachNotes();
      this._mountBoards();
    }

    _makeBlank(opts) {
      const k = this._qs.length;
      const ok = [];
      opts.forEach((o, i) => { if (o.ok) ok.push(i); });
      const q = { mode: 'choice', no: k + 1, options: opts, ok, multi: ok.length > 1, sel: [], btn: null };
      const b = el('button', 'uf-blank');
      b.type = 'button';
      b.dataset.k = k;
      if (this.hasAttribute('no-number-dot')) b.dataset.noDot = '1';
      if (this.hasAttribute('hide-number')) {
        b.append(el('span', 'uf-val'), el('span', 'uf-mark'));
      } else {
        b.append(el('span', 'uf-no', String(q.no)), el('span', 'uf-val'), el('span', 'uf-mark'));
      }
      q.btn = b;
      this._qs.push(q);
      this._paint(q);
      return b;
    }

    _makeTextBlank(answers) {
      const k = this._qs.length;
      const q = { mode: 'text', no: k + 1, answers, value: '', input: null, wrap: null, mark: null };
      const wrap = el('span', 'uf-blank uf-tblank');
      wrap.dataset.k = k;
      if (this.hasAttribute('no-number-dot')) wrap.dataset.noDot = '1';
      if (!this.hasAttribute('hide-number')) wrap.appendChild(el('span', 'uf-no', String(q.no)));

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'uf-tfield';
      input.autocomplete = 'off';
      input.spellcheck = false;
      const maxLen = answers.reduce((m, a) => Math.max(m, a.length), 0);
      input.size = Math.max(3, maxLen + 1);
      q.input = input;
      wrap.appendChild(input);

      const mark = el('span', 'uf-mark');
      q.mark = mark;
      wrap.appendChild(mark);

      q.wrap = wrap;
      this._qs.push(q);
      this._paint(q);
      return wrap;
    }

    _judge(q) {
      if (q.mode === 'text') {
        const norm = this.hasAttribute('normalize-width') ? fullWidthToHalf : (s) => s;
        const v = squash(norm(q.value));
        if (!v) return false;
        return q.answers.some((a) => squash(norm(a)) === v); // 永遠區分大小寫（case sensitive）
      }
      return q.sel.length > 0 && q.sel.length === q.ok.length && q.sel.every((i) => q.ok.includes(i));
    }

    _selText(q) {
      if (q.mode === 'text') return q.value;
      return q.sel.map((i) => q.options[i].text).join(' / ');
    }

    _paint(q) {
      if (q.mode === 'text') return this._paintText(q);
      const done = this._graded(q);
      const picked = q.sel.length > 0;
      const res = done ? this._judge(q) : null;
      q.btn.querySelector('.uf-val').textContent = picked ? this._selText(q) : (done ? this._lab('label-unanswered') : (this._board ? '？' : '▾'));
      q.btn.querySelector('.uf-mark').textContent = done ? (res ? this._lab('label-correct') : this._lab('label-incorrect')) : '';
      q.btn.classList.toggle('is-picked', picked);
      q.btn.classList.toggle('is-ok', done && res === true);
      q.btn.classList.toggle('is-bad', done && res === false);
      q.btn.disabled = done && !this._board;
      if (q.board) this._paintBoard(q);
    }

    _paintText(q) {
      const done = this._done;
      const picked = q.value.trim().length > 0;
      const res = done ? this._judge(q) : null;
      q.wrap.classList.toggle('is-picked', picked && !done);
      q.wrap.classList.toggle('is-ok', done && res === true);
      q.wrap.classList.toggle('is-bad', done && res === false);
      q.input.disabled = done;
      q.mark.textContent = done ? (res ? this._lab('label-correct') : (picked ? this._lab('label-incorrect') : this._lab('label-unanswered'))) : '';
      const old = q.wrap.querySelector('.uf-hint-ans');
      if (old) old.remove();
      if (done && !res && this.hasAttribute('show-answer-on-wrong')) {
        const hint = el('span', 'uf-hint-ans', this._lab('label-correct-answer-prefix') + q.answers.join(' / '));
        q.wrap.appendChild(hint);
        // 提示文字可能很長（尤其英文答案），這格暫時解除緊湊模式的不換行／最大寬度限制，
        // 避免內容撐破外框邊界、疊到下一個挖空格（與容器高度無關，是外框本身的 CSS 限制）
        q.wrap.classList.add('uf-has-hint');
      } else {
        q.wrap.classList.remove('uf-has-hint');
      }
    }

    _renderAns() {
      const a = this._ans;
      a.textContent = '';
      a.hidden = false;

      if (!this._hideTable) {
        const scroll = el('div', 'uf-scroll');
        const table = el('table', 'uf-table');
        const tb = el('tbody');
        const r1 = el('tr');
        const r2 = el('tr');
        this._cells = [];
        this._qs.forEach((q) => {
          r1.appendChild(el('th', null, q.no + '.'));
          const td = el('td');
          r2.appendChild(td);
          this._cells.push(td);
        });
        tb.append(r1, r2);
        table.appendChild(tb);
        scroll.appendChild(table);
        a.appendChild(scroll);
      } else {
        this._cells = [];
      }

      const bar = el('div', 'uf-bar');
      this._submitBtn = el('button', 'uf-btn is-primary', this._lab('label-submit'));
      this._submitBtn.type = 'button';
      this._submitBtn.dataset.act = 'submit';
      const resetBtn = el('button', 'uf-btn is-ghost', this._lab('label-reset'));
      resetBtn.type = 'button';
      resetBtn.dataset.act = 'reset';
      if (this._stepMode) {
        this._submitBtn = null;
        bar.append(resetBtn);
      } else {
        bar.append(this._submitBtn, resetBtn);
      }

      a.appendChild(bar);
      if (!this._hideTable) this._qs.forEach((q, k) => this._paintAns(k));
    }

    _isPicked(q) {
      return q.mode === 'text' ? q.value.trim().length > 0 : q.sel.length > 0;
    }

    _paintAns(k) {
      if (this._hideTable) return;
      const q = this._qs[k];
      const td = this._cells[k];
      td.textContent = '';
      td.className = '';
      const picked = this._isPicked(q);
      const graded = this._graded(q);
      td.appendChild(document.createTextNode(picked ? this._selText(q) : (graded ? this._lab('label-unanswered') : '')));
      if (graded) {
        const res = this._judge(q);
        td.classList.add(res ? 'is-ok' : 'is-bad');
        td.appendChild(el('span', 'uf-mark', res ? this._lab('label-correct') : this._lab('label-incorrect')));
      }
    }

    _openMenu(q) {
      this.closeMenu();
      const m = this._menu;
      const style = this.getAttribute('option-style') || 'alpha'; // alpha | digit | cjk
      m.textContent = '';
      if (q.multi) m.appendChild(el('div', 'uf-hint', this._lab('label-multi-hint')));
      q.options.forEach((o, i) => {
        const b = el('button', 'uf-opt' + (q.sel.includes(i) ? ' is-on' : ''));
        b.type = 'button';
        b.dataset.i = i;
        b.append(el('span', 'uf-key', optionKey(style, i)), el('span', 'uf-text', o.text));
        m.appendChild(b);
      });
      m.hidden = false;
      this._openQ = q;
      q.btn.classList.add('is-open');
      this._place();
    }

    closeMenu() {
      if (!this._menu) return;
      if (this._openQ) this._openQ.btn.classList.remove('is-open');
      this._openQ = null;
      this._menu.hidden = true;
    }

    _place() {
      const q = this._openQ;
      if (!q) return;
      const m = this._menu;
      const r = q.btn.getBoundingClientRect();
      m.style.left = '0px';
      m.style.top = '0px';
      const mw = m.offsetWidth;
      const mh = m.offsetHeight;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const gap = 6;
      let top = r.bottom + gap;
      if (top + mh > vh - 8) {
        if (r.top - gap - mh >= 8) top = r.top - gap - mh;
        else top = Math.max(8, vh - 8 - mh);
      }
      const left = Math.min(Math.max(8, r.left), Math.max(8, vw - 8 - mw));
      m.style.left = left + 'px';
      m.style.top = top + 'px';
    }

    _pick(q, i, optEl) {
      if (q.multi) {
        const at = q.sel.indexOf(i);
        if (at >= 0) q.sel.splice(at, 1);
        else q.sel.push(i);
        q.sel.sort((a, b) => a - b);
        if (optEl) optEl.classList.toggle('is-on', at < 0);
      } else {
        q.sel = [i];
      }
      this._paint(q);
      this._paintAns(q.no - 1);
      if (!q.multi) this.closeMenu();
      else this._place();
      this.dispatchEvent(new CustomEvent('fillin-change', {
        bubbles: true,
        detail: { no: q.no, selected: q.sel.map((x) => q.options[x].text) }
      }));
    }

    submit() {
      if (this._done || !this._qs.length) return;
      this.closeMenu();
      this._done = true;
      const results = this._qs.map((q) => {
        const r = { no: q.no, correct: this._judge(q), answered: this._isPicked(q) };
        if (q.qid) r.id = q.qid;
        return r;
      });
      clearTimeout(this._nextTimer);
      this._qs.forEach((q, k) => { this._paint(q); this._paintAns(k); });
      this._paintNotes();
      this._paintStep();
      if (this._submitBtn) this._submitBtn.disabled = true;
      this._writeResults(results);
      this._alert(this._stepMode
        ? this._lab('label-score').replace('{score}', results.filter((r) => r.correct).length).replace('{total}', results.length)
        : this._lab('label-submitted'), 'info');
      /* score、total、allCorrect 讓 link-when 能用 detail-match="allCorrect:true" 只在全對時串接；value 是作答內容，可給 do="feed" */
      const values = this._qs.map((q) => ({ no: q.no, value: q.mode === 'text' ? String(q.value || '') : (q.sel || []).map((x) => q.options[x].text).join(' / ') }));
      const score = results.filter((r) => r.correct).length;
      this.dispatchEvent(new CustomEvent('fillin-submit', {
        bubbles: true,
        detail: { results, score, total: results.length, allCorrect: score === results.length, values, value: values.map((v) => v.no + '. ' + v.value).join('\n') }
      }));
    }

    reset() {
      if (!this._srcFrag) return;
      this.closeMenu();
      clearTimeout(this._nextTimer);
      this._done = false;
      this._step = 0;
      this._alerts.replaceChildren();
      this._clearResults();

      if (this._bank && this.hasAttribute('reshuffle-on-reset')) {
        // 題庫模式：重新抽題
        if (window.UiBank) window.UiBank.release(this.getAttribute('bank-group'), this._bankPicked);
        this._srcEl = this._bankSource();
        this._build(true);
        this._renderAns();
      } else if (this.hasAttribute('reshuffle-on-reset') && this.hasAttribute('random')) {
        this._build(false);
        this._renderAns();
      } else {
        if (!this._qs.length) return;
        this._qs.forEach((q) => {
          q.locked = false;
          if (q.mode === 'text') { q.value = ''; q.input.value = ''; }
          else q.sel = [];
        });
        this._qs.forEach((q, k) => {
          this._paint(q);
          this._paintAns(k);
        });
        if (this._submitBtn) this._submitBtn.disabled = false;
        this._paintNotes();
        if (this._stepMode) this._go(0, true);
      }
      this.dispatchEvent(new CustomEvent('fillin-reset', { bubbles: true }));
    }

    /* ── mode="square" 與 mode="step" ── */

    _graded(q) {
      return this._done || !!q.locked;
    }

    get _scene() {
      const v = String(this.getAttribute('scene') || '').trim().toLowerCase();
      return SCENES.includes(v) ? v : 'block';
    }

    // theme 屬性：一個色名，或用逗號分隔的多個色名（依選項順序循環）；未設定時自動配色
    _palette() {
      const raw = String(this.getAttribute('theme') || '').trim();
      if (raw) {
        const list = raw.split(/[,，]/).map((s) => s.trim()).filter(Boolean).map((s) => {
          const c = normColor(s);
          if (c && (!window.CSS || !CSS.supports || CSS.supports('color', c))) return c;
          this._warnColor('theme', s);
          return null;
        }).filter(Boolean);
        if (list.length) return list;
      }
      return AUTO_THEME.map((n) => BRAND[n]);
    }

    // 空格所在的段落（li、p、div…）；直接寫在 main-box 裡的散句先包成一行
    _hostOf(btn) {
      let host = btn.parentElement.closest(BLOCK_SEL);
      if (host && host !== this._main && this._main.contains(host)) return host;
      let n = btn;
      while (n.parentNode !== this._main) n = n.parentNode;
      const isInline = (x) => x && !(x.nodeType === 1 && (x.matches(BLOCK_SEL) || x.matches('ans-box')));
      let first = n;
      while (isInline(first.previousSibling)) first = first.previousSibling;
      host = el('div', 'uf-line');
      this._main.insertBefore(host, first);
      let cur = first;
      while (isInline(cur)) {
        const next = cur.nextSibling;
        host.appendChild(cur);
        cur = next;
      }
      return host;
    }

    _mountBoards() {
      if (!this._board || !this._main) return;
      this._main.querySelectorAll('.uf-boards').forEach((n) => n.remove());
      if (this._ro) this._ro.disconnect();
      const scene = this._scene;
      this.setAttribute('data-uf-scene', scene);
      const palette = this._palette();
      this._wraps = new Map();
      this._qs.forEach((q, k) => {
        const host = this._hostOf(q.btn);
        q.host = host;
        let wrap = this._wraps.get(host);
        if (!wrap) {
          wrap = el('div', 'uf-boards');
          if (host.matches('p,h1,h2,h3,h4,h5,h6,table')) host.parentNode.insertBefore(wrap, host.nextSibling);
          else host.insertBefore(wrap, Array.from(host.children).find((c) => c.classList.contains('uf-notes')) || null);
          this._wraps.set(host, wrap);
        }
        this._makeBoard(q, k, scene, palette);
        wrap.appendChild(q.board);
        if (this._ro) this._ro.observe(q.field);
      });
      this._mountStepUi(scene);
      this._qs.forEach((q) => this._paint(q));
      if (this._stepMode && this._qs.length) this._go(Math.min(this._step, this._qs.length - 1), false);
      this._queue();
    }

    _makeBoard(q, k, scene, palette) {
      const orbit = scene === 'orbit' || scene === 'orbit-sm';
      const board = el('div', 'uf-board uf-sc-' + (orbit ? 'orbit' : scene) + (scene === 'orbit-sm' ? ' uf-sm' : ''));
      board.dataset.k = k;
      board.style.setProperty('--uf-m', palette[0]);
      const head = el('div', 'uf-bhead');
      if (!this.hasAttribute('hide-number') && scene !== 'radio') {
        head.appendChild(el('span', 'uf-bno', scene === 'proof' ? String(q.no).padStart(2, '0') : String(q.no)));
      }
      head.appendChild(el('span', 'uf-bhint', q.multi ? this._lab('label-multi-hint') : ''));
      q.res = el('span', 'uf-bres');
      head.appendChild(q.res);

      const field = el('div', 'uf-field' + (q.multi ? ' is-multi' : ''));
      field.style.setProperty('--uf-n', q.options.length);
      const style = this.getAttribute('option-style') || 'alpha';

      if (scene === 'line' || scene === 'radio' || orbit) q.art = svgEl('svg', { class: 'uf-art' }, field);
      if (scene === 'line') {
        q.rail = svgEl('path', { class: 'uf-rail-main' }, q.art);
        q.ties = svgEl('path', { class: 'uf-ties' }, q.art);
        q.branches = q.options.map(() => svgEl('path', { class: 'uf-branch', pathLength: 100 }, q.art));
        q.node = svgEl('circle', { class: 'uf-node', r: 16 }, q.art);
        q.nodeNo = svgEl('text', { class: 'uf-node-no' }, q.art);
        q.nodeNo.textContent = this.hasAttribute('hide-number') ? '' : q.no;
      }
      if (orbit) {
        q.dial = svgEl('circle', { class: 'uf-dial', r: scene === 'orbit-sm' ? 50 : 87 }, q.art);
        q.rings = this._qs.map((x, n) => svgEl('path', { class: 'uf-ring', 'data-step': n }, q.art));
        q.pointers = svgEl('g', {}, q.art);
        q.core = el('div', 'uf-core');
        q.core.appendChild(el('span'));
        field.appendChild(q.core);
      }
      if (scene === 'radio') {
        q.ticks = svgEl('path', { class: 'uf-scale' }, q.art);
        q.majors = svgEl('path', { class: 'uf-scale is-major' }, q.art);
        q.needles = (q.multi ? q.options : [null]).map(() => {
          const g = svgEl('g', { class: 'uf-needle' }, q.art);
          svgEl('line', {}, g);
          svgEl('polygon', {}, g);
          return g;
        });
        this._bindTuner(q, field);
      }
      if (scene === 'slide') {
        q.thumb = el('span', 'uf-thumb');
        field.appendChild(q.thumb);
      }

      q.choices = q.options.map((o, i) => {
        const b = el('button', 'uf-choice');
        b.type = 'button';
        b.dataset.i = i;
        b.style.setProperty('--uf-c', palette[i % palette.length]);
        const key = optionKey(style, i);
        const text = el('span', 'uf-text', o.text);
        const flag = el('span', 'uf-flag');
        if (scene === 'ticket') {
          const serial = el('span', 'uf-serial');
          serial.append(el('span', null, 'No.' + q.no), el('span', 'uf-key', key));
          const body = el('span', 'uf-body');
          body.append(text, flag);
          const stub = el('span', 'uf-stub');
          stub.appendChild(this._barcode(o.text));
          b.append(serial, body, stub);
        } else if (scene === 'radio') {
          b.append(text, flag);
        } else {
          b.append(el('span', 'uf-key', key), text, flag);
          if (scene === 'proof') {
            const loop = svgEl('svg', { class: 'uf-loop', viewBox: '0 0 100 50', preserveAspectRatio: 'none' }, b);
            svgEl('path', {
              d: 'M19 7C53 -3 99 6 98 25C97 37 51 53 23 37C-2 31 -3 17 17 9C31 3 53 1 71 5',
              pathLength: 100,
              'vector-effect': 'non-scaling-stroke'
            }, loop);
          }
        }
        field.appendChild(b);
        return b;
      });

      board.append(head, field);
      if (scene === 'radio') board.appendChild(this._makeDeck(q));
      q.board = board;
      q.field = field;
    }

    // 票根上的條碼圖樣：依選項文字產生，純裝飾
    _barcode(text) {
      const svg = svgEl('svg', { class: 'uf-bars', viewBox: '0 0 120 23', preserveAspectRatio: 'none' });
      let x = 0;
      let i = 0;
      while (x < 117) {
        const c = text.charCodeAt(i % text.length) + i;
        const w = 1 + (c % 3);
        svgEl('rect', { x, y: 0, width: w, height: 23 }, svg);
        x += w + 2 + (c % 2);
        i++;
      }
      return svg;
    }

    _paintBoard(q) {
      const graded = this._graded(q);
      const right = graded ? this._judge(q) : false;
      const reveal = graded && !right;
      const picked = q.sel.length > 0;
      q.board.classList.toggle('has-pick', picked);
      q.board.classList.toggle('is-graded', graded);
      q.board.classList.toggle('is-ok', graded && right);
      q.board.classList.toggle('is-bad', graded && !right);
      // 句中已填的字沿用該選項的顏色（有設定 picked-color 時以它為準）
      if (picked && !this.hasAttribute('picked-color')) q.btn.style.setProperty('--uf-picked', q.choices[q.sel[0]].style.getPropertyValue('--uf-c'));
      else q.btn.style.removeProperty('--uf-picked');
      q.res.textContent = graded ? this._lab(right ? 'label-correct' : (picked ? 'label-incorrect' : 'label-unanswered')) : '';
      q.choices.forEach((b, i) => {
        const on = q.sel.includes(i);
        const ok = q.options[i].ok;
        const answer = reveal && ok && !on;
        b.classList.toggle('is-on', on);
        b.classList.toggle('is-ok', graded && on && ok);
        b.classList.toggle('is-bad', graded && on && !ok);
        b.classList.toggle('is-answer', answer);
        b.disabled = graded;
        b.querySelector('.uf-flag').textContent = answer ? this._lab('label-answer')
          : (graded && on ? this._lab(ok ? 'label-correct' : 'label-incorrect') : (on ? '✓' : ''));
      });
      this._queue();
    }

    // 版面相關的圖形（分岔線、滑塊、環、指針）統一在下一個畫面更新時重畫
    _queue() {
      if (this._raf) return;
      this._raf = requestAnimationFrame(() => {
        this._raf = 0;
        this._qs.forEach((q) => this._layout(q));
      });
    }

    _layout(q) {
      if (!q.field || !q.field.clientWidth) return;
      const scene = q.board.classList;
      if (scene.contains('uf-sc-line')) this._layLine(q);
      else if (scene.contains('uf-sc-slide')) this._laySlide(q);
      else if (scene.contains('uf-sc-orbit')) this._layOrbit(q);
      else if (scene.contains('uf-sc-radio')) this._layRadio(q);
    }

    _state(q) {
      if (this._graded(q)) return this._judge(q) ? 'is-ok' : 'is-bad';
      return q.sel.length ? 'is-picked' : '';
    }

    _layLine(q) {
      const f = q.field;
      const tall = f.clientWidth / q.options.length < 150;
      f.classList.toggle('is-tall', tall);
      const W = f.clientWidth;
      const H = f.offsetHeight;
      const x0 = tall ? 23 : W / 2;
      const y0 = 25;
      q.rail.setAttribute('d', tall ? `M${x0} 0V${H}` : `M0 ${y0}H${W}`);
      let ties = '';
      for (let p = 9; p < (tall ? H : W); p += 23) ties += tall ? `M${x0 - 9} ${p}h18` : `M${p} ${y0 - 9}v18`;
      q.ties.setAttribute('d', ties);
      q.choices.forEach((b, i) => {
        const path = q.branches[i];
        let d;
        if (tall) {
          const y = b.offsetTop + b.offsetHeight / 2;
          d = `M${x0} ${y0}V${y - 12}Q${x0} ${y} ${x0 + 12} ${y}H${b.offsetLeft}`;
        } else {
          const x = b.offsetLeft + b.offsetWidth / 2;
          const y = b.offsetTop;
          const mid = 53;
          const dir = x > x0 ? 1 : -1;
          const r = Math.min(12, Math.abs(x - x0) / 2);
          d = Math.abs(x - x0) < 2 ? `M${x0} ${y0}V${y}`
            : `M${x0} ${y0}V${mid - r}Q${x0} ${mid} ${x0 + dir * r} ${mid}H${x - dir * r}Q${x} ${mid} ${x} ${mid + r}V${y}`;
        }
        path.setAttribute('d', d);
        const on = q.sel.includes(i);
        const answer = b.classList.contains('is-answer');
        path.style.setProperty('--uf-b', this._graded(q) ? (q.options[i].ok ? 'var(--uf-ok)' : 'var(--uf-bad)') : b.style.getPropertyValue('--uf-c'));
        path.classList.toggle('is-answer', answer);
        if (path.classList.contains('is-on') !== on) {
          path.classList.toggle('is-on', on);
          // 選中的分岔線移到最上層
          if (on) q.art.insertBefore(path, q.node);
        }
      });
      q.node.setAttribute('cx', x0);
      q.node.setAttribute('cy', y0);
      q.nodeNo.setAttribute('x', x0);
      q.nodeNo.setAttribute('y', y0);
      const state = this._state(q);
      q.node.style.stroke = state === 'is-ok' ? 'var(--uf-ok)' : (state === 'is-bad' ? 'var(--uf-bad)' : (state ? q.choices[q.sel[0]].style.getPropertyValue('--uf-c') : ''));
    }

    _laySlide(q) {
      const f = q.field;
      f.classList.toggle('is-tall', f.clientWidth / q.options.length < 130);
      const b = !q.multi && q.sel.length ? q.choices[q.sel[0]] : null;
      q.thumb.classList.toggle('is-shown', !!b);
      if (!b) return;
      q.thumb.style.width = b.offsetWidth + 'px';
      q.thumb.style.height = b.offsetHeight + 'px';
      q.thumb.style.transform = `translate(${b.offsetLeft}px,${b.offsetTop}px)`;
      q.thumb.style.setProperty('--uf-t', this._graded(q) ? (this._judge(q) ? 'var(--uf-ok)' : 'var(--uf-bad)') : b.style.getPropertyValue('--uf-c'));
    }

    _layOrbit(q) {
      const f = q.field;
      const n = q.options.length;
      // 軌道與小軌道只差在尺寸
      const sm = q.board.classList.contains('uf-sm');
      const z = sm
        ? { R: 39, bwMax: 130, frac: 0.33, reach: 39, gap: 10, pad: 6, tallW: 290, maxN: 6, tallCy: 55, pin: 5 }
        : { R: 72, bwMax: 230, frac: 0.28, reach: 130, gap: 19, pad: 9, tallW: 520, maxN: 8, tallCy: 95, pin: 6 };
      const R = z.R;
      const W = f.clientWidth;
      const rad = (deg) => deg * Math.PI / 180;
      let tall = W < z.tallW || n > z.maxN;
      let spots = null;
      let cy = 0;
      const cx = W / 2;
      if (!tall) {
        f.classList.remove('is-tall');
        const bw = Math.min(z.bwMax, Math.floor(W * z.frac));
        q.choices.forEach((b) => { b.style.width = bw + 'px'; });
        const h = Math.max(...q.choices.map((b) => b.offsetHeight));
        const angles = n === 2 ? [180, 0] : n === 3 ? [-90, 30, 150] : n === 4 ? [-150, -30, 30, 150]
          : q.options.map((o, i) => -90 + i * 360 / n);
        const rx = Math.min((W - bw) / 2 - 6, R + bw / 2 + z.reach);
        let ry = R + h / 2 + z.gap;
        const clash = (list) => list.some((a, i) => {
          const dx = Math.max(0, Math.abs(a.x) - bw / 2);
          const dy = Math.max(0, Math.abs(a.y) - h / 2);
          if (Math.hypot(dx, dy) < R + z.gap) return true;
          return list.some((c, j) => j > i && Math.abs(a.x - c.x) < bw + z.pad && Math.abs(a.y - c.y) < h + z.pad);
        });
        for (let t = 0; t < 13; t++) {
          spots = angles.map((a) => ({ x: rx * Math.cos(rad(a)), y: ry * Math.sin(rad(a)) }));
          if (!clash(spots)) break;
          ry += z.gap;
          if (t === 12) tall = true;
        }
        if (!tall) {
          const top = Math.min(-R - z.gap, ...spots.map((p) => p.y - h / 2));
          const bottom = Math.max(R + z.gap, ...spots.map((p) => p.y + h / 2));
          cy = z.pad - top;
          f.style.height = Math.ceil(bottom - top + z.pad * 2) + 'px';
          q.choices.forEach((b, i) => {
            b.style.left = Math.round(cx + spots[i].x - bw / 2) + 'px';
            b.style.top = Math.round(cy + spots[i].y - b.offsetHeight / 2) + 'px';
          });
        }
      }
      if (tall) {
        f.classList.add('is-tall');
        f.style.height = '';
        q.choices.forEach((b) => { b.style.width = b.style.left = b.style.top = ''; });
        cy = z.tallCy;
      }
      q.core.style.left = cx + 'px';
      q.core.style.top = cy + 'px';
      const span = q.core.firstChild;
      // 小軌道的圓心放不下長字，改顯示選項代號（句中空格仍顯示完整文字）
      let shown = q.sel.length ? this._selText(q) : '？';
      if (sm && q.sel.length && shown.length > 8) shown = q.sel.map((i) => optionKey(this.getAttribute('option-style') || 'alpha', i)).join(' ');
      span.textContent = shown;
      span.style.color = q.sel.length ? (this._graded(q) ? (this._judge(q) ? 'var(--uf-ok)' : 'var(--uf-bad)') : q.choices[q.sel[0]].style.getPropertyValue('--uf-c')) : '';
      q.dial.setAttribute('cx', cx);
      q.dial.setAttribute('cy', cy);

      // 外圈：每個空格一段，兼當進度環
      const total = q.rings.length;
      const gap = total > 1 ? 6 : 0;
      const at = (deg) => `${cx + R * Math.cos(rad(deg))} ${cy + R * Math.sin(rad(deg))}`;
      q.rings.forEach((p, i) => {
        const a = -90 + i * 360 / total + gap / 2;
        const z = -90 + (i + 1) * 360 / total - gap / 2 - (total > 1 ? 0 : 0.1);
        p.setAttribute('d', `M${at(a)}A${R} ${R} 0 ${z - a > 180 ? 1 : 0} 1 ${at(z)}`);
        p.setAttribute('class', 'uf-ring ' + this._state(this._qs[i]) + (this._qs[i] === q ? ' is-current' : ''));
      });

      // 指針：從中心指向已選的選項
      const key = q.sel.join() + '|' + this._graded(q) + '|' + W + '|' + tall;
      if (key === q.pointerKey) return;
      q.pointerKey = key;
      q.pointers.replaceChildren();
      if (tall) return;
      q.sel.forEach((i) => {
        const b = q.choices[i];
        const px = spots[i].x;
        const py = spots[i].y;
        const len = Math.hypot(px, py);
        const edge = Math.min(px ? b.offsetWidth / 2 / Math.abs(px) : 1, py ? b.offsetHeight / 2 / Math.abs(py) : 1);
        const ex = cx + px * (1 - edge);
        const ey = cy + py * (1 - edge);
        const color = this._graded(q) ? (q.options[i].ok ? 'var(--uf-ok)' : 'var(--uf-bad)') : b.style.getPropertyValue('--uf-c');
        const line = svgEl('path', { class: 'uf-pointer', pathLength: 100, d: `M${cx + px / len * (R + z.pad)} ${cy + py / len * (R + z.pad)}L${ex} ${ey}` }, q.pointers);
        const pin = svgEl('circle', { class: 'uf-pin', r: z.pin, cx: ex, cy: ey }, q.pointers);
        line.style.setProperty('--uf-p', color);
        pin.style.setProperty('--uf-p', color);
      });
    }

    // 調頻的下半部：訊號格、旋鈕，step 模式另有預設鍵記錄對錯
    _makeDeck(q) {
      const deck = el('div', 'uf-deck');
      const signal = el('div', 'uf-signal');
      q.bars = Array.from({ length: 5 }, (x, i) => {
        const bar = el('i');
        bar.style.height = (12 + i * 6) + 'px';
        signal.appendChild(bar);
        return bar;
      });
      signal.appendChild(el('span', null, '訊號'));
      const knob = svgEl('svg', { class: 'uf-knob', viewBox: '0 0 79 79' });
      svgEl('circle', { class: 'uf-knob-face', cx: 39, cy: 39, r: 36 }, knob);
      let grip = '';
      for (let a = 0; a < 360; a += 15) {
        const x = Math.cos(a * Math.PI / 180);
        const y = Math.sin(a * Math.PI / 180);
        grip += `M${39 + x * 29} ${39 + y * 29}L${39 + x * 33} ${39 + y * 33}`;
      }
      svgEl('path', { class: 'uf-knob-grip', d: grip }, knob);
      svgEl('circle', { class: 'uf-knob-cap', cx: 39, cy: 39, r: 22 }, knob);
      q.hand = svgEl('line', { class: 'uf-knob-hand', x1: 39, y1: 35, x2: 39, y2: 21 }, knob);
      deck.append(signal, knob);
      q.presets = [];
      if (this._stepMode) {
        const keys = el('div', 'uf-presets');
        q.presets = this._qs.map((x, n) => {
          const b = el('button', 'uf-preset');
          b.type = 'button';
          b.dataset.step = n;
          keys.appendChild(b);
          return b;
        });
        deck.appendChild(keys);
      }
      return deck;
    }

    // 調頻：單選題可以拖指針，放開時對準最近的電台
    _bindTuner(q, field) {
      const point = (e) => {
        const r = field.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      };
      field.addEventListener('pointerdown', (e) => {
        if (q.multi || this._graded(q) || e.button > 0) return;
        q.drag = { x: e.clientX, y: e.clientY, on: false };
      });
      field.addEventListener('pointermove', (e) => {
        const d = q.drag;
        if (!d) return;
        if (!(e.buttons & 1)) { q.drag = null; return; }
        if (!d.on) {
          if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 9) return;
          d.on = true;
          if (field.setPointerCapture) field.setPointerCapture(e.pointerId);
          q.needles[0].classList.add('is-drag');
        }
        const p = point(e);
        const tall = field.classList.contains('is-tall');
        const at = Math.max(9, Math.min((tall ? field.offsetHeight : field.clientWidth) - 9, tall ? p.y : p.x));
        q.needles[0].style.transform = tall ? `translate(0px,${at}px)` : `translate(${at}px,0px)`;
      });
      const end = (e, commit) => {
        const d = q.drag;
        q.drag = null;
        if (!d || !d.on) return;
        q.needles[0].classList.remove('is-drag');
        if (commit) {
          // 放開後緊接著的 click 不再重複作答
          q.swallow = true;
          setTimeout(() => { q.swallow = false; }, 0);
          this._choose(q, this._nearest(q, point(e)));
        }
        this._queue();
      };
      field.addEventListener('pointerup', (e) => end(e, true));
      field.addEventListener('pointercancel', (e) => end(e, false));
    }

    _nearest(q, p) {
      const tall = q.field.classList.contains('is-tall');
      const gap = (b) => Math.abs(tall ? b.offsetTop + b.offsetHeight / 2 - p.y : b.offsetLeft + b.offsetWidth / 2 - p.x);
      return q.choices.reduce((best, b, i) => (gap(b) < gap(q.choices[best]) ? i : best), 0);
    }

    _layRadio(q) {
      const f = q.field;
      const tall = f.clientWidth / q.options.length < 110;
      f.classList.toggle('is-tall', tall);
      const W = f.clientWidth;
      const H = f.offsetHeight;
      let minor = '';
      let major = '';
      for (let p = 13, i = 0; p < (tall ? H : W) - 9; p += 13, i++) {
        const big = i % 5 === 0;
        const len = big ? 19 : 9;
        const path = tall ? `M6 ${p}h${len}` : `M${p} ${H - 9}v-${len}`;
        if (big) major += path;
        else minor += path;
      }
      q.ticks.setAttribute('d', minor);
      q.majors.setAttribute('d', major);
      const middle = (b) => (tall ? b.offsetTop + b.offsetHeight / 2 : b.offsetLeft + b.offsetWidth / 2);
      const graded = this._graded(q);
      q.needles.forEach((g, k) => {
        const i = q.multi ? k : q.sel[0];
        const on = q.sel.length ? (!q.multi || q.sel.includes(k)) : k === 0;
        g.style.display = on ? '' : 'none';
        // 還沒作答時指針停在刻度起點
        const at = q.sel.length && on ? middle(q.choices[i]) : 16;
        if (!q.drag || !q.drag.on) g.style.transform = tall ? `translate(0px,${at}px)` : `translate(${at}px,0px)`;
        const line = g.firstChild;
        const ends = tall ? { x1: 13, y1: 0, x2: W - 6, y2: 0 } : { x1: 0, y1: 13, x2: 0, y2: H - 6 };
        Object.keys(ends).forEach((key) => line.setAttribute(key, ends[key]));
        g.lastChild.setAttribute('points', tall ? '3,-15 3,15 23,0' : '-15,3 15,3 0,23');
        if (graded && q.sel.length && on) g.style.setProperty('--uf-p', q.options[i].ok ? 'var(--uf-ok)' : 'var(--uf-bad)');
        else g.style.removeProperty('--uf-p');
      });
      const ratio = q.sel.length ? middle(q.choices[q.sel[0]]) / (tall ? H : W) : 0;
      q.hand.style.transform = `rotate(${-115 + 230 * ratio}deg)`;
      // 訊號格隨答對數增強
      const right = this._qs.filter((x) => this._graded(x) && this._judge(x)).length;
      const lit = right ? Math.max(1, Math.round(right / this._qs.length * q.bars.length)) : 0;
      q.bars.forEach((bar, i) => bar.classList.toggle('is-lit', i < lit));
      q.presets.forEach((b, i) => {
        const x = this._qs[i];
        b.className = 'uf-preset ' + (this._graded(x) ? this._state(x) : '') + (x === q ? ' is-current' : '');
      });
    }

    _boardClick(e) {
      const preset = e.target.closest('.uf-preset');
      if (preset) {
        this._go(+preset.dataset.step, true);
        return;
      }
      const dial = e.target.closest('.uf-sc-radio .uf-field');
      if (dial) {
        const q = this._qs[+dial.closest('.uf-board').dataset.k];
        if (q.swallow) return;
        // 點刻度盤空白處也能對台
        if (!e.target.closest('.uf-choice')) {
          if (!q.multi) {
            const r = dial.getBoundingClientRect();
            this._choose(q, this._nearest(q, { x: e.clientX - r.left, y: e.clientY - r.top }));
          }
          return;
        }
      }
      const choice = e.target.closest('.uf-choice');
      if (choice) {
        this._choose(this._qs[+choice.closest('.uf-board').dataset.k], +choice.dataset.i);
        return;
      }
      if (!this._stepMode) return;
      const ring = e.target.closest('.uf-ring');
      if (ring) {
        this._go(+ring.getAttribute('data-step'), true);
        return;
      }
      const blank = e.target.closest('.uf-blank');
      if (blank) this._go(+blank.dataset.k, true);
    }

    _choose(q, i) {
      if (this._graded(q)) return;
      this._pick(q, i, null);
      if (!this._stepMode) return;
      // step：單選題點了就批改，複選題按「確定」才批改
      if (q.multi) this._paintStep();
      else this._lock(q);
    }

    _lock(q) {
      if (this._graded(q) || !q.sel.length) return;
      q.locked = true;
      this._paint(q);
      this._paintAns(q.no - 1);
      this._paintNotes();
      this._paintStep();
      if (this._qs.every((x) => x.locked)) {
        this.submit();
        return;
      }
      const k = q.no - 1;
      if (this.hasAttribute('auto-next') && k < this._qs.length - 1) {
        const ms = parseInt(this.getAttribute('auto-next'), 10);
        this._nextTimer = setTimeout(() => { if (this._step === k) this._go(k + 1, true); }, ms >= 0 ? ms : AUTO_NEXT_MS);
      }
    }

    _mountStepUi(scene) {
      if (this._progress) this._progress.remove();
      if (this._nav) this._nav.remove();
      this._progress = this._nav = null;
      if (!this._stepMode || !this._qs.length) return;

      // 軌道與調頻的進度畫在場景裡
      if (!['orbit', 'orbit-sm', 'radio'].includes(scene)) {
        const bar = el('div', 'uf-progress uf-pg-' + scene);
        this._dots = [];
        this._rails = [];
        this._qs.forEach((q, k) => {
          const b = el('button', null, scene === 'ticket' ? 'No.' + q.no : String(q.no));
          b.type = 'button';
          b.dataset.step = k;
          this._dots.push(b);
          if (scene === 'line') {
            const stop = el('span', 'uf-stop');
            const rail = el('i');
            this._rails.push(rail);
            stop.append(rail, b);
            bar.appendChild(stop);
          } else {
            bar.appendChild(b);
          }
        });
        this._train = null;
        this._pageNo = null;
        if (scene === 'line') {
          this._train = svgEl('svg', { class: 'uf-train', viewBox: '0 0 59 33' }, bar);
          this._train.innerHTML = TRAIN_SVG;
        }
        if (scene === 'proof') {
          this._pageNo = el('span', 'uf-pageno');
          bar.appendChild(this._pageNo);
        }
        bar.addEventListener('click', (e) => {
          const b = e.target.closest('[data-step]');
          if (b) this._go(+b.dataset.step, true);
        });
        this._main.parentNode.insertBefore(bar, this._main);
        this._progress = bar;
      } else {
        this._dots = [];
      }

      const nav = el('div', 'uf-nav');
      const make = (act, cls, label) => {
        const b = el('button', 'uf-btn ' + cls, this._lab(label));
        b.type = 'button';
        b.dataset.nav = act;
        return b;
      };
      this._prevBtn = make('prev', 'is-ghost', 'label-prev');
      this._countEl = el('span', 'uf-count');
      this._checkBtn = make('check', 'is-primary', 'label-check');
      this._nextBtn = make('next', 'is-ghost', 'label-next');
      nav.append(this._prevBtn, this._countEl, this._checkBtn, this._nextBtn);
      nav.addEventListener('click', (e) => {
        const b = e.target.closest('[data-nav]');
        if (!b) return;
        if (b.dataset.nav === 'check') this._lock(this._qs[this._step]);
        else this._go(this._step + (b.dataset.nav === 'next' ? 1 : -1), true);
      });
      this._main.parentNode.insertBefore(nav, this._main.nextSibling);
      this._nav = nav;
    }

    // step：切到第 k 個空格，只顯示它所在的段落與選項
    _go(k, animate) {
      const n = this._qs.length;
      if (!n) return;
      clearTimeout(this._nextTimer);
      this._step = Math.max(0, Math.min(n - 1, k));
      const cur = this._qs[this._step];
      this._qs.forEach((q) => {
        q.board.classList.toggle('uf-off', q !== cur);
        q.host.classList.toggle('uf-off', !q.host.contains(cur.btn));
        q.btn.classList.toggle('is-current', q === cur);
      });
      this._wraps.forEach((w) => w.classList.toggle('uf-off', !w.contains(cur.board)));
      cur.board.classList.remove('uf-enter');
      if (animate) {
        void cur.board.offsetWidth;
        cur.board.classList.add('uf-enter');
      }
      cur.pointerKey = null;
      this._paintStep();
      this._queue();
    }

    _paintStep() {
      if (!this._stepMode || !this._nav) return;
      const n = this._qs.length;
      const k = this._step;
      const cur = this._qs[k];
      const graded = this._graded(cur);
      this._dots.forEach((b, i) => {
        const q = this._qs[i];
        const state = this._graded(q) ? (this._judge(q) ? 'is-ok' : 'is-bad') : '';
        b.className = state + (i === k ? ' is-current' : '');
        if (this._rails[i]) this._rails[i].className = state;
      });
      // 列車：這一站批改完就開往下一站
      if (this._train) {
        const at = graded && k < n - 1 ? k + 1 : k;
        this._train.style.left = ((at + 0.5) / n * 100) + '%';
      }
      const label = this._lab('label-step').replace('{no}', k + 1).replace('{total}', n);
      if (this._pageNo) this._pageNo.textContent = label;
      this._countEl.textContent = label;
      this._prevBtn.disabled = k === 0;
      this._nextBtn.disabled = k === n - 1;
      this._nextBtn.className = 'uf-btn ' + (graded && k < n - 1 ? 'is-primary' : 'is-ghost');
      this._checkBtn.hidden = !cur.multi || graded;
      this._checkBtn.disabled = !cur.sel.length;
    }

    _resultsBox() {
      const id = this.getAttribute('results-id');
      return id ? document.getElementById(id) : null;
    }

    // 結果寫入位置：優先用結果區塊內帶 data-uf-results 的元素，否則在區塊末端附加一個容器。
    // 區塊內其他 HTML 與其他元件一律不動。
    _slot(box, create) {
      let slot = box.querySelector('[data-uf-results]');
      if (slot) return slot;
      slot = Array.from(box.children).find((c) => c.hasAttribute('data-uf-auto')) || null;
      if (!slot && create) {
        slot = el('div', 'uf-results');
        slot.setAttribute('data-uf-auto', '');
        box.appendChild(slot);
      }
      return slot;
    }

    _clearResults() {
      const box = this._resultsBox();
      if (!box) return;
      const slot = this._slot(box, false);
      if (!slot) return;
      if (slot.hasAttribute('data-uf-auto')) slot.remove();
      else slot.replaceChildren();
    }

    _writeResults(results) {
      const box = this._resultsBox();
      if (!box) return;
      const items = results.map((r) => {
        const state = r.correct ? this._lab('label-correct') : (r.answered ? this._lab('label-incorrect') : this._lab('label-unanswered'));
        const item = el('div', 'uf-result', r.no + '. ' + state);
        item.dataset.no = r.no;
        item.dataset.state = r.correct ? 'correct' : 'incorrect';
        item.dataset.answered = r.answered ? 'true' : 'false';
        return item;
      });
      this._slot(box, true).replaceChildren(...items);
    }

    _alert(msg, type) {
      const bad = type === 'bad';
      const a = el('div', 'alert uf-alert ' + (bad ? 'alert-danger is-bad' : 'alert-info'), msg);
      a.setAttribute('role', 'alert');
      this._alerts.replaceChildren(a);
    }
  }

  customElements.define('main-box', MainBox);
  customElements.define('ans-box', AnsBox);
  customElements.define('ui-fillin', UiFillin);
})();
/* ── 色名標籤 <c-blue>、<c-key> 等：所有元件共用同一份，頁面上只注入一次 ── */
(function () {
  'use strict';
  if (typeof document === 'undefined' || document.getElementById('ui-color-tags')) return;
  var COLORS = { shell:'#C6C7BD', vanilla:'#DBEDD8', yellow:'#E3D322', pink:'#FF91D7', red:'#EF6661', green:'#71CD76', blue:'#5DBAE8', brave:'#4F8BFF', violet:'#B484E8', gray:'#86877F', key:'#51DBCF', calm:'#A3C4BC', quiet:'#8EA4DE', sage:'#96AE76', playful:'#FFA987', urgent:'#FF2E63', energetic:'#B6FF00', dreamy:'#C394CD', salmon:'#FFC88A' };
  var css = [];
  Object.keys(COLORS).forEach(function (k) { css.push('c-' + k + '{color:' + COLORS[k] + '}'); });
  var s = document.createElement('style'); s.id = 'ui-color-tags'; s.textContent = css.join('\n');
  (document.head || document.documentElement).appendChild(s);
  if (typeof window !== 'undefined' && !window.UiColorTags) { window.UiColorTags = { colors: COLORS }; }
})();
