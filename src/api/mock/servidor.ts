/**
 * Servidor mock do modo demonstração.
 *
 * Responde às mesmas rotas da API Spring (backend/), com os mesmos status HTTP e o
 * mesmo formato de erro ({ timestamp, status, mensagem, caminho }). Os dados ficam
 * no localStorage de quem está testando, então cada visitante tem a sua própria
 * "barbearia" e nada afeta outras pessoas.
 */
import {
  AgendamentoMock,
  BancoMock,
  BarbeiroMock,
  UsuarioMock,
  criarBancoInicial,
} from './dados';

// v2: senhas passaram a ser guardadas como hash. Trocar a chave descarta o formato antigo.
const CHAVE_BANCO = 'fahcortes_mock_db_v2';
const LATENCIA_MS = 150;

/** Mesmos horários de atendimento do back-end (AgendamentoService.HORARIOS_ATENDIMENTO). */
const HORARIOS_ATENDIMENTO = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'];

/** SHA-256 (Web Crypto) da senha com um prefixo fixo. Nunca guardamos a senha em texto puro. */
async function hashSenha(senha: string): Promise<string> {
  const bytes = new TextEncoder().encode(`fahcortes-demo:${senha}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
}

// ---------- Persistência ----------

function carregarBanco(): BancoMock {
  try {
    const salvo = localStorage.getItem(CHAVE_BANCO);
    if (salvo) return JSON.parse(salvo) as BancoMock;
  } catch {
    // localStorage indisponível ou corrompido: recomeça do seed
  }
  return criarBancoInicial();
}

function salvarBanco(banco: BancoMock): void {
  try {
    localStorage.setItem(CHAVE_BANCO, JSON.stringify(banco));
  } catch {
    // sem localStorage a demo continua funcionando, só não persiste
  }
}

// ---------- Respostas ----------

function json(status: number, corpo: unknown): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function erro(status: number, mensagem: string, caminho: string): Response {
  return json(status, { timestamp: new Date().toISOString(), status, mensagem, caminho });
}

// ---------- Token (mesmo formato de um JWT, sem assinatura real) ----------

function base64Url(texto: string): string {
  const bytes = new TextEncoder().encode(texto);
  let binario = '';
  bytes.forEach(b => { binario += String.fromCharCode(b); });
  return btoa(binario).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodificarBase64Url(texto: string): string {
  const base64 = texto.replace(/-/g, '+').replace(/_/g, '/');
  const binario = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
  const bytes = Uint8Array.from(binario, c => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function gerarToken(usuario: UsuarioMock): string {
  const cabecalho = base64Url(JSON.stringify({ alg: 'none', typ: 'JWT' }));
  const payload = base64Url(JSON.stringify({
    sub: usuario.email,
    id: usuario.id,
    role: usuario.role,
    exp: Math.floor(Date.now() / 1000) + 60 * 60,
  }));
  return `${cabecalho}.${payload}.demo`;
}

function usuarioDoToken(banco: BancoMock, headers: Record<string, string>): UsuarioMock | null {
  const auth = headers['Authorization'];
  if (!auth?.startsWith('Bearer ')) return null;
  try {
    const payload = JSON.parse(decodificarBase64Url(auth.slice(7).split('.')[1]));
    if (typeof payload.exp === 'number' && payload.exp * 1000 < Date.now()) return null;
    return banco.usuarios.find(u => u.id === payload.id) ?? null;
  } catch {
    return null;
  }
}

// ---------- Conversões para o formato da API ----------

function usuarioResponse(u: UsuarioMock) {
  return { id: u.id, nome: u.nome, email: u.email, telefone: u.telefone, role: u.role };
}

function barbeiroResponse(b: BarbeiroMock, usuarioId?: number) {
  return {
    id: b.id,
    nome: b.nome,
    especialidade: b.especialidade,
    experiencia: b.experiencia,
    fotoUrl: b.fotoUrl,
    curtidas: b.curtidasBase + b.curtidoPor.length,
    curtidoPorMim: usuarioId !== undefined && b.curtidoPor.includes(usuarioId),
  };
}

function agendamentoResponse(banco: BancoMock, a: AgendamentoMock) {
  const cliente = banco.usuarios.find(u => u.id === a.clienteId);
  const barbeiro = banco.barbeiros.find(b => b.id === a.barbeiroId);
  const servico = banco.servicos.find(s => s.id === a.servicoId);
  const unidade = a.unidadeId ? banco.unidades.find(u => u.id === a.unidadeId) : undefined;
  return {
    id: a.id,
    cliente: { id: a.clienteId, nome: cliente?.nome ?? `Cliente #${a.clienteId}` },
    barbeiro: { id: a.barbeiroId, nome: barbeiro?.nome ?? `Barbeiro #${a.barbeiroId}` },
    servico: servico ?? { id: a.servicoId, descricao: `Serviço #${a.servicoId}`, valor: 0 },
    unidade: unidade ? { id: unidade.id, nome: unidade.nome } : null,
    dataHora: a.dataHora,
    status: a.status,
    observacoes: a.observacoes,
    criadoEm: a.criadoEm,
  };
}

/** "2026-03-15T09:00:00" no horário local, sem fuso (igual ao LocalDateTime do Java). */
function agoraLocalIso(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

// ---------- Roteamento ----------

const RECURSOS_CATALOGO = ['servicos', 'planos', 'produtos', 'unidades'] as const;

export async function responderMock(endpoint: string, options: RequestInit): Promise<Response> {
  await new Promise(resolve => setTimeout(resolve, LATENCIA_MS));

  const url = new URL(endpoint, 'http://demo.local');
  const caminho = url.pathname;
  const metodo = (options.method ?? 'GET').toUpperCase();
  const headers = (options.headers ?? {}) as Record<string, string>;
  const corpo = typeof options.body === 'string' && options.body ? JSON.parse(options.body) : {};

  const banco = carregarBanco();
  const usuario = usuarioDoToken(banco, headers);
  const partes = caminho.split('/').filter(Boolean); // ex.: ['barbeiros', '3', 'curtir']

  const exigirLogin = (): Response | null =>
    usuario ? null : erro(401, 'autenticação necessária', caminho);

  // ----- Autenticação -----
  if (caminho === '/auth/login' && metodo === 'POST') {
    const encontrado = banco.usuarios.find(
      u => u.email.toLowerCase() === String(corpo.email ?? '').trim().toLowerCase()
    );
    if (!encontrado || encontrado.senhaHash !== await hashSenha(String(corpo.senha ?? ''))) {
      return erro(401, 'email ou senha inválidos', caminho);
    }
    return json(200, { token: gerarToken(encontrado), usuario: usuarioResponse(encontrado), role: encontrado.role });
  }

  if (caminho === '/auth/register' && metodo === 'POST') {
    const email = String(corpo.email ?? '').trim().toLowerCase();
    const senha = String(corpo.senha ?? '');
    if (!corpo.nome || !email || senha.length < 8) {
      return erro(400, 'nome, email e senha (mínimo de 8 caracteres) são obrigatórios', caminho);
    }
    if (!/[A-Za-z]/.test(senha) || !/\d/.test(senha)) {
      return erro(400, 'senha: a senha deve conter pelo menos uma letra e um número', caminho);
    }
    if (banco.usuarios.some(u => u.email.toLowerCase() === email)) {
      return erro(409, 'email já está em uso', caminho);
    }
    // Igual ao back-end: o cadastro público sempre cria USER.
    const novo: UsuarioMock = { id: banco.proximoId++, nome: String(corpo.nome).trim(), email, senhaHash: await hashSenha(senha), telefone: corpo.telefone, role: 'USER' };
    banco.usuarios.push(novo);
    salvarBanco(banco);
    return json(201, usuarioResponse(novo));
  }

  if (caminho === '/users/me' && metodo === 'GET') {
    return exigirLogin() ?? json(200, usuarioResponse(usuario!));
  }

  // ----- Barbeiros -----
  if (partes[0] === 'barbeiros') {
    const ativos = banco.barbeiros.filter(b => b.ativo);

    if (partes.length === 1 && metodo === 'GET') {
      return json(200, [...ativos].sort((a, b) => a.nome.localeCompare(b.nome)).map(b => barbeiroResponse(b, usuario?.id)));
    }

    const barbeiro = ativos.find(b => b.id === Number(partes[1]));

    if (partes.length === 3 && partes[2] === 'curtir') {
      const semLogin = exigirLogin();
      if (semLogin) return semLogin;
      if (!barbeiro) return erro(404, `barbeiro ${partes[1]} não encontrado`, caminho);
      if (metodo === 'POST' && !barbeiro.curtidoPor.includes(usuario!.id)) {
        barbeiro.curtidoPor.push(usuario!.id);
      }
      if (metodo === 'DELETE') {
        barbeiro.curtidoPor = barbeiro.curtidoPor.filter(id => id !== usuario!.id);
      }
      salvarBanco(banco);
      return json(200, barbeiroResponse(barbeiro, usuario!.id));
    }

    if (partes.length === 2 && metodo === 'GET') {
      return barbeiro
        ? json(200, barbeiroResponse(barbeiro, usuario?.id))
        : erro(404, `barbeiro ${partes[1]} não encontrado`, caminho);
    }

    // Escrita do catálogo: só ADMIN, e a demo pública não tem conta admin.
    return exigirLogin() ?? erro(403, 'acesso negado', caminho);
  }

  // ----- Catálogo: serviços, planos, produtos, unidades -----
  const recurso = RECURSOS_CATALOGO.find(r => r === partes[0]);
  if (recurso) {
    const lista = banco[recurso] as Array<{ id: number }>;
    if (metodo === 'GET' && partes.length === 1) return json(200, lista);
    if (metodo === 'GET' && partes.length === 2) {
      const item = lista.find(i => i.id === Number(partes[1]));
      return item ? json(200, item) : erro(404, `${recurso.slice(0, -1)} ${partes[1]} não encontrado`, caminho);
    }
    return exigirLogin() ?? erro(403, 'acesso negado', caminho);
  }

  // ----- Agendamentos -----
  if (partes[0] === 'agendamentos') {
    if (partes[1] === 'horarios-ocupados' && metodo === 'GET') {
      const barbeiroId = Number(url.searchParams.get('barbeiroId'));
      const data = url.searchParams.get('data') ?? '';
      return json(200, banco.agendamentos
        .filter(a => a.barbeiroId === barbeiroId && a.status !== 'CANCELADO' && a.dataHora.startsWith(data))
        .map(a => a.dataHora.substring(11, 16))
        .sort());
    }

    const semLogin = exigirLogin();
    if (semLogin) return semLogin;
    const eu = usuario!;

    if (partes.length === 1 && metodo === 'POST') {
      const barbeiro = banco.barbeiros.find(b => b.id === corpo.barbeiroId && b.ativo);
      if (!barbeiro) return erro(404, `barbeiro ${corpo.barbeiroId} não encontrado`, caminho);
      if (!banco.servicos.some(s => s.id === corpo.servicoId)) {
        return erro(404, `serviço ${corpo.servicoId} não encontrado`, caminho);
      }
      const dataHora = String(corpo.dataHora ?? '').substring(0, 16) + ':00';
      if (!corpo.dataHora || new Date(dataHora) <= new Date()) {
        return erro(400, 'dataHora: a data e o horário devem estar no futuro', caminho);
      }
      if (!HORARIOS_ATENDIMENTO.includes(dataHora.substring(11, 16))) {
        return erro(400, `horário fora do atendimento. Horários disponíveis: [${HORARIOS_ATENDIMENTO.join(', ')}]`, caminho);
      }
      const ocupado = banco.agendamentos.some(
        a => a.barbeiroId === barbeiro.id && a.dataHora === dataHora && a.status !== 'CANCELADO'
      );
      if (ocupado) return erro(409, 'o barbeiro já tem um agendamento neste horário', caminho);

      const novo: AgendamentoMock = {
        id: banco.proximoId++,
        clienteId: eu.id,
        barbeiroId: barbeiro.id,
        servicoId: corpo.servicoId,
        unidadeId: corpo.unidadeId || undefined,
        dataHora,
        status: 'CONFIRMADO',
        observacoes: corpo.observacoes || undefined,
        criadoEm: agoraLocalIso(),
      };
      banco.agendamentos.push(novo);
      salvarBanco(banco);
      return json(201, agendamentoResponse(banco, novo));
    }

    if (partes[1] === 'me' && metodo === 'GET') {
      return json(200, banco.agendamentos
        .filter(a => a.clienteId === eu.id)
        .sort((a, b) => b.dataHora.localeCompare(a.dataHora))
        .map(a => agendamentoResponse(banco, a)));
    }

    if (partes.length === 1 && metodo === 'GET') {
      // Agenda da barbearia: a demo só tem conta de cliente.
      return erro(403, 'acesso negado', caminho);
    }

    if (partes.length === 3 && partes[2] === 'cancelar' && metodo === 'PATCH') {
      const agendamento = banco.agendamentos.find(a => a.id === Number(partes[1]));
      if (!agendamento) return erro(404, `agendamento ${partes[1]} não encontrado`, caminho);
      if (agendamento.clienteId !== eu.id) {
        return erro(403, 'somente o cliente, o barbeiro ou um administrador pode cancelar este agendamento', caminho);
      }
      if (agendamento.status !== 'CONFIRMADO') {
        return erro(409, 'somente agendamentos confirmados podem ser cancelados', caminho);
      }
      agendamento.status = 'CANCELADO';
      salvarBanco(banco);
      return json(200, agendamentoResponse(banco, agendamento));
    }

    return erro(403, 'acesso negado', caminho);
  }

  return erro(404, 'recurso não encontrado', caminho);
}
