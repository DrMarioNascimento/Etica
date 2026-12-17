// Limiar Ético · Um dia — retorno por nível de estresse da situação.
// Funções puras: recebem os pontos do resumo e devolvem frases em conceitos éticos.
// O nível é o da situação na história, e não o que a pessoa sentiu. As cenas mudam de um nível para outro,
// então as frases descrevem o que aconteceu neste percurso e convidam à discussão; não são diagnóstico.
import { NIVEIS, NOME_NIVEL } from './dados.js?v=2.11';
import { CONCEITOS_DA_LEITURA } from './glossario.js?v=2.11';

const media = (lista, f) => lista.length ? lista.reduce((s, x) => s + f(x), 0) / lista.length : null;
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

export function agruparPorNivel(pontos) {
  const g = Object.fromEntries(NIVEIS.map(n => [n, []]));
  for (const p of pontos) if (p.nivel && g[p.nivel]) g[p.nivel].push(p);
  return g;
}

function contar(grupo, aplica) { return grupo.filter(aplica).length; }

export function gerarRetorno(pontos, opcoes = {}) {
  const instituicao = opcoes.instituicao || 'a empresa';
  const g = agruparPorNivel(pontos);
  const alto = g.alto, baixo = g.baixo;
  const temComparacao = alto.length >= 2 && baixo.length >= 2;
  const achados = [];

  // Peso atribuído pelo roteiro. Cada dimensão é calculada diretamente,
  // sem tomar a diferença de uma delas como medida das outras duas.
  const eixos = ['impulso', 'emocao', 'razao'];
  const porNivel = NIVEIS.map(n => ({
    nivel: n, nome: NOME_NIVEL[n], cenas: g[n].map(p => p.titulo), total: g[n].length,
    ...Object.fromEntries(eixos.map(k => [k, media(g[n], p => p[k])]))
  }));
  if (temComparacao) {
    const nomes = { impulso: 'impulso', emocao: 'emoção', razao: 'razão' };
    const comparar = eixo => {
      const percentual = grupo => (100 * media(grupo, p => p[eixo])).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%';
      return nomes[eixo] + ' passou de ' + percentual(baixo) + ' para ' + percentual(alto);
    };
    achados.push({
      id: 'razao-emocao', titulo: 'Impulso, emoção e razão',
      texto: 'Nas cenas de menor e maior pressão, o peso médio atribuído pelo roteiro ao ' +
        comparar('impulso') + ', o da ' + comparar('emocao') + ' e o da ' + comparar('razao') +
        '. As cenas também mudam. Que outro fator pode explicar uma diferença ou uma semelhança?'
    });
  }

  // 2. Coleguismo
  for (const n of ['alto', 'baixo']) {
    const gr = g[n];
    if (!gr.length) continue;
    const pres = contar(gr, p => p.prot.includes('colegas'));
    const sac = contar(gr, p => p.sac.includes('colegas'));
    if (pres + sac === 0) continue;
    const partes = [];
    if (pres) partes.push(`cooperação em ${plural(pres, 'decisão', 'decisões')}`);
    if (sac) partes.push(`custo para a equipe em ${plural(sac, 'decisão', 'decisões')}`);
    achados.push({ id: `colegas-${n}`, titulo: 'Coleguismo', texto: `Nas cenas de ${NOME_NIVEL[n]}, o roteiro sugere ${partes.join(' e ')}.` });
  }

  // 3. Meta pessoal no lugar dos colegas
  for (const n of ['alto', 'baixo']) {
    const k = contar(g[n], p => p.sac.includes('colegas') && p.prot.includes('meta'));
    if (k) achados.push({ id: `meta-colegas-${n}`, titulo: 'Meta pessoal e coleguismo', texto: `Em ${plural(k, 'cena', 'cenas')} de ${NOME_NIVEL[n]}, uma meta pessoal entrou em conflito com o trabalho da equipe. Que alternativas estavam ao alcance?` });
  }

  // 4. Justiça e equidade sem perder a empresa, o curso, a escola ou o projeto
  for (const n of ['alto', 'baixo', 'medio']) {
    const k = g[n].filter(p => p.prot.includes('justica') && (['empresa', 'instituicao'].some(c => p.prot.includes(c) && !p.sac.includes(c)) || (p.prot.includes('curso') && !p.sac.includes('curso'))));
    if (k.length) {
      const o = k.some(p => p.prot.includes('instituicao')) ? instituicao : k.some(p => p.prot.includes('empresa')) ? 'a empresa' : 'o curso';
      achados.push({ id: `justica-${n}`, titulo: 'Justiça e equidade', texto: `Em ${plural(k.length, 'cena', 'cenas')} de ${NOME_NIVEL[n]}, o roteiro associa a escolha a critérios de justiça e a interesses que envolvem ${o}. Como você explicaria a decisão?` });
    }
  }

  // 5. Ética profissional
  for (const n of ['alto', 'baixo']) {
    const gr = g[n];
    if (!gr.length) continue;
    const pres = contar(gr, p => p.prot.includes('profissional'));
    const sac = contar(gr, p => p.sac.includes('profissional'));
    if (pres + sac === 0) continue;
    achados.push({
      id: `profissional-${n}`, titulo: 'Ética profissional',
      texto: pres
        ? `Nas cenas de ${NOME_NIVEL[n]}, o roteiro identifica atenção a deveres profissionais em ${plural(pres, 'escolha', 'escolhas')}` + (sac ? ` e possíveis conflitos em ${sac}.` : '.')
        : `Nas cenas de ${NOME_NIVEL[n]}, o roteiro identifica um possível conflito com deveres profissionais em ${plural(sac, 'escolha', 'escolhas')}.`
    });
  }

  // 6. Virtudes
  if (temComparacao) {
    const d = media(alto, p => p.virtude) - media(baixo, p => p.virtude);
    if (Math.abs(d) >= 0.3) {
      achados.push({
        id: 'virtudes', titulo: 'Virtudes',
        texto: d > 0
          ? 'O roteiro atribuiu mais peso à lente das virtudes nas cenas de maior pressão. Em qual delas você reconhece prudência ou coragem?'
          : 'O roteiro atribuiu mais peso à lente das virtudes nas cenas de menor pressão. Em qual delas você reconhece prudência ou coragem?'
      });
    }
  }

  // 7. Certo e desfecho
  if (temComparacao) {
    const d = media(alto, p => p.certoDesfecho) - media(baixo, p => p.certoDesfecho);
    if (Math.abs(d) >= 0.25) {
      achados.push({
        id: 'certo-desfecho', titulo: 'Dever e consequência',
        texto: d > 0
          ? 'O peso relativo de princípios e deveres foi maior nas cenas de maior pressão. Qual foi o papel das consequências previstas por você?'
          : 'O roteiro deu mais peso relativo às consequências nas cenas de maior pressão. Que deveres você considerou?'
      });
    }
  }

  for (const a of achados) {
    const familia = a.id.replace(/-(alto|medio|baixo)$/, '');
    a.conceitos = CONCEITOS_DA_LEITURA[familia] || [];
  }

  return { porNivel, achados, temComparacao };
}
