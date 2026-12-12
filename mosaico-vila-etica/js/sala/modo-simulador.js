import { conectar } from "./transporte.js";
import { JOGO, codigoValido, formularioCodigo, mensagemCodigo, normalizar } from "./entrada.js";

const app = document.getElementById("app");
const codigo = normalizar(new URLSearchParams(location.search).get("sala"));

function entrada() {
  app.innerHTML = `<main class="ent-wrap"><form class="ent-card escuro" novalidate>
    <p class="ent-rot">Conduzir</p><h1>Simulador de aula</h1>
    <p class="ent-aviso">Primeiro crie uma sala no painel do professor. Depois use o código dessa sala aqui. O ensaio é local: não muda a aula, os participantes ou os registros da sala.</p>
    <button class="btn professor block" type="button" id="autenticar">Entrar com Google</button>
    <label class="ent-field" for="cod">Código da sua sala</label>
    <input class="ent-cod" id="cod" maxlength="5" autocomplete="off" autocapitalize="characters" aria-describedby="erro">
    <button class="btn block" type="submit" id="abrir-ensaio">Abrir ensaio</button>
    <p class="ent-erro" id="erro" role="alert"></p><a class="ent-link" href="../professor/index.html">Painel do professor</a>
  </form></main>`;
  const input = document.getElementById("cod"), erro = document.getElementById("erro");
  const login = document.getElementById("autenticar"), abrir = document.getElementById("abrir-ensaio");
  input.value = codigo;
  const banco = conectar();
  let autorizado = false;
  const checar = async (b, user) => {
    autorizado = !!user && await b.ehMestre(user.email);
    login.hidden = autorizado;
    if (user && !autorizado) erro.textContent = "Esta conta não está autorizada a conduzir a atividade.";
    return autorizado;
  };
  banco.then(async (b) => {
    await checar(b, await b.usuario());
    login.onclick = () => {
      b.entrarGoogleNoToque().then((u) => checar(b, u)).catch(() => { erro.textContent = "Não consegui autenticar a conta Google."; });
    };
  }).catch(() => { erro.textContent = "Não consegui verificar a autorização. Confira a conexão."; });
  formularioCodigo(input, async (cod) => {
    erro.textContent = mensagemCodigo(cod);
    if (!codigoValido(cod)) return;
    abrir.disabled = true;
    try {
      const b = await banco, u = await b.usuario();
      if (!(await checar(b, u))) { if (!u) erro.textContent = "Entre com a conta Google autorizada."; return; }
      const sala = await b.ler("salas/" + cod);
      if (sala?.jogo !== JOGO || sala?.dono !== u.uid) {
        erro.textContent = "Essa sala não existe ou não pertence à conta autorizada."; return;
      }
      // A verificação não anexa o ensaio à sala; o jogo local fica intacto.
      await import("../sim.js");
    } catch { erro.textContent = "Não consegui confirmar a sala. Confira a conexão."; }
    finally { abrir.disabled = false; }
  });
}
entrada();
