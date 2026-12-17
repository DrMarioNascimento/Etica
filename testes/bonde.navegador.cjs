// Teste opcional de interface. Com Playwright e Chromium, execute node testes/bonde.navegador.cjs.
// CHROMIUM_PATH permite indicar uma instalação local do Chromium.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const raiz = path.resolve(__dirname, '..');
const origem = 'http://127.0.0.1';

async function abrir(browser, pagina, width, height) {
  const p = await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  await p.route('**/*', route => {
    const url = new URL(route.request().url());
    const file = path.resolve(raiz, '.' + url.pathname);
    if (url.origin !== origem || !file.startsWith(raiz + path.sep) || !fs.existsSync(file)) return route.abort();
    return route.fulfill({path:file});
  });
  // O teste do retorno do Quick Look dispensa câmera, USDZ e dados externos.
  await p.addInitScript(() => Object.defineProperty(navigator,'connection',{value:{saveData:true}}));
  await p.goto(origem + '/' + pagina);
  return p;
}

async function testarCena(browser, pasta, width, height) {
  const p = await abrir(browser,pasta+'/index.html',width,height);
  await p.click('[aria-label="Desviar o bonde"]');
  await p.click('#btnMap');
  assert.equal(await p.evaluate(() => timerInterval),null);
  await p.click('#freeModeToggle');
  await p.locator('#scenarioSideSlider').press('End');
  await p.locator('#scenarioTimeSlider').press('Home');
  await p.click('#scenarioOk');
  assert.ok(await p.evaluate(() => !houveComando && !pendingDecision && !timerInterval));
  await p.click('[aria-label="Reproduzir"]');
  await p.setViewportSize({width:height,height:width});
  await p.waitForSelector('.rotate-prompt');
  await p.waitForFunction(() => !timerInterval && !resultadoDaRodada);
  await p.setViewportSize({width,height});
  await p.waitForSelector('.eb-painel');
  assert.match(await p.innerText('.eb-pergunta'),/Nenhum comando/);
  assert.deepEqual(await p.locator('.eb-saldo b').allTextContents(),['3','2']);
  await p.close();
}

async function testarRetorno(browser) {
  const p = await abrir(browser,'dilema-bonde-3d/ar/index.html?quicklook',390,844);
  await p.locator('#linkAR').evaluate(a => a.onclick = e => e.preventDefault());
  await p.click('#linkAR');
  await p.click('#eb-voltar');
  await p.fill('[name=nPrincipal]','1');
  await p.fill('[name=nRamal]','2');
  await p.press('[name=nRamal]','Enter');
  assert.equal(await p.locator('.eb-titulo').count(),0);
  await p.click('button[value=ramal]');
  assert.match(await p.innerText('.eb-titulo'),/Desvio · conforme seu relato/);
  assert.deepEqual(await p.locator('.eb-saldo b').allTextContents(),['2','1']);
  await p.getByText('Para mim',{exact:true}).click();
  await p.getByText('Minha leitura pessoal · opcional',{exact:true}).click();
  for (const item of ['Impulso','Emoção','Razão']) await p.getByRole('button',{name:item+' · 5 de 5'}).click();
  assert.equal(await p.locator('.eb-valores button[aria-pressed=true]').count(),3);
  const fundos = await p.locator('.eb-valores').first().locator('button').evaluateAll(btns=>btns.map(b=>getComputedStyle(b).background));
  assert.notEqual(fundos[0], fundos[4]);
  await p.getByText('Fechar',{exact:true}).click();
  await p.waitForSelector('.eb-valores',{state:'detached'});
  await p.close();
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    await testarCena(browser,'dilema-bonde',1280,800);
    await testarCena(browser,'dilema-bonde-mobile',844,390);
    await testarRetorno(browser);
    console.log('Bonde OK. Troca de cenário, rotação, ausência de comando e relato explícito de rota.');
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e); process.exitCode=1;});
