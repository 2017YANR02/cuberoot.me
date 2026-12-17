// Served as a module by the optional local editor launcher, never by Next.
// All imports point into the user's Humanoit checkout.
const sim = new URLSearchParams(location.search).get('sim');
const session = location.hash.slice(1);
const resume = new URLSearchParams(location.search).get('resume');
const draftKey = '/cuberoot-draft';
const draftCache = 'cuberoot-editor-v1';
if (/^[0-9a-f-]{36}$/.test(session) && /^http:\/\/(127\.0\.0\.1|localhost):3000$/.test(sim)) {
  const start = setInterval(() => {
    const ctx = window.humanoit;
    if (!ctx || ctx.loading || document.documentElement.dataset.ready !== 'true') return;
    clearInterval(start);
    mount(ctx);
  }, 300);
  setTimeout(() => clearInterval(start), 120000);
}

async function preset(ctx) {
  // Keep editable parameters on the editor origin. Imported GLBs contain
  // baked surfaces and must never inherit an unrelated editor session.
  if (resume) {
    const response = await caches.match(draftKey, {cacheName: draftCache});
    const draft = await response?.json();
    if (draft?.session === resume) {
      await ctx.replace(draft.state, {fit:false, keep:true});
      return;
    }
    ctx.notify('Editor draft unavailable. Opening the default character.', true);
  }
  const { facePackages, faceRecipe, hairPackages, readLibraryFile } = await import('/src/content/character-library.js');
  const { useFace } = await import('/src/app/face-recipe.js');
  const { checkedRecipe } = await import('/src/app/storage.js');
  const { createWardrobe, addGarment } = await import('/src/clothing/wardrobe.js');
  const { applyHands } = await import('/src/extremities/hand-presets.js');
  const { builtInHands } = await import('/src/content/hand-presets.js');
  const { applyFeet } = await import('/src/extremities/foot-presets.js');
  const { builtInFeet } = await import('/src/content/foot-presets.js');
  const { readHairFile } = await import('/src/hair-studio/library.js');
  const key = hairPackages.find(item => item.id === 'shadow-blonde').keys[1];
  const style = await readHairFile(new File([await readLibraryFile(key)], 'Shadow Blonde.hair'));
  const face = facePackages.find(item => item.id === 'sora-05');
  const s = ctx.snapshot();
  useFace(s, checkedRecipe(faceRecipe(face, await readLibraryFile(face.keys[0]))), false);
  applyHands(s, builtInHands[0].identity, 'both', {pose: false});
  applyFeet(s, builtInFeet[0].identity, 'both', {pose: false});
  s.wardrobe = createWardrobe();
  addGarment(s.wardrobe, 'highTops');
  s.pose = 't';
  s.angles = {};
  if (style.item) s.attachments.groom = style.item;
  else delete s.attachments.groom;
  Object.assign(s.look, {
    clothing: true, outer: 'warmup', bottom: 'trousers', showHair: true, hair: 'studio',
    groom: {...style.groom, title: style.name, libraryId: '', recentId: ''}, head: 'none',
    hairColor: style.color, shade: 'studio', skinLibrary: 'porcelain', skinTileBump: 52,
    skinTileRough: 59, skinNormal: 58, skinTileTint: 0, top: '#28516b', shorts: '#152944',
    trim: '#c4dee3', skin: '#e7bfaa', light: 'daylight',
  });
  await ctx.replace(s, {fit:false, keep:true});
}

async function send(ctx) {
  const {confirmExport} = await import('/src/app/download.js');
  const {confirmHairExport} = await import('/src/hair-studio/export-terms.js');
  const {withBakedHair} = await import('/src/hair-studio/bake.js');
  const {glb} = await import('/src/studio/rig-export.js');
  const studio = ctx.stage.figure.studio;
  if (ctx.loading || ctx.motion?.active || ctx.s.engine !== 'epic' || ctx.s.pose !== 't' || !ctx.s.look.clothing)
    throw Error('Pause motion, enable clothing and choose T-pose before sending.');
  if (!await confirmExport()) return;
  if (studio?.root.visible && !await confirmHairExport(ctx.s.look.groom, studio.asset, studio.assetId)) return;
  const draft = Response.json({session, state: ctx.snapshot()});
  const bake = () => withBakedHair(ctx, () => glb(ctx.stage, 'CubeRoot', 1024, null, {state: ctx.s}));
  const bytes = await (ctx.eyes ? ctx.eyes.still(bake) : bake());
  if (bytes.byteLength > 96 * 1024 * 1024) throw Error('Model exceeds 96 MB. Reduce outfit complexity.');
  const channel = new BroadcastChannel(session);
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Reopen the editor from CubeRoot.')), 45000);
      channel.onmessage = e => {
        if (e.data === 'received') { clearTimeout(timer); resolve(); }
        if (e.data === 'rejected') { clearTimeout(timer); reject(Error('CubeRoot could not save the model.')); }
      };
      channel.postMessage({type: 'cuberoot:rigged-model', bytes: bytes.buffer});
    });
  } finally { channel.close(); }
  try { await (await caches.open(draftCache)).put(draftKey, draft); }
  catch { ctx.notify('Sent to CubeRoot, but the editor draft could not be saved.', true); return; }
  ctx.notify('Sent to CubeRoot');
}

async function mount(ctx) {
  const button = document.createElement('button');
  button.type = 'button';
  button.style.cssText = 'position:fixed;bottom:40px;left:50%;transform:translateX(-50%);z-index:90;padding:10px 18px;border-radius:8px;background:#eef3fe;color:#101521;font:600 14px system-ui';
  document.body.append(button);
  const run = async (title, task) => {
    button.disabled = true;
    button.textContent = title;
    try { await task(ctx); }
    catch (error) { ctx.notify(error.message, true); }
    finally { button.disabled = false; button.textContent = '应用到模拟器 / Send to CubeRoot'; }
  };
  button.onclick = () => run('导出中 / Exporting…', send);
  await run('准备人物 / Loading…', preset);
}
