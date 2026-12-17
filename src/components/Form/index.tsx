import './Form.css';

export interface Servico {
  id: number;
  nome: string;
  preco: number;
  duracao?: number;
}

export interface BarbeiroOpcao {
  id: number;
  nome: string;
}

export interface UnidadeOpcao {
  id: number;
  nome: string;
}

/** O cliente é a pessoa logada: não há campos de nome/telefone/e-mail. */
export interface AgendamentoData {
  unidade: string;
  servico: string;
  barbeiro: string;
  data: string;
  horario: string;
  observacoes: string;
}

interface FormProps {
  formData: AgendamentoData;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  onLimpar?: () => void;
  nomeCliente?: string | null;
  servicos?: Servico[];
  barbeiros?: BarbeiroOpcao[];
  unidades?: UnidadeOpcao[];
  horariosOcupados?: string[];
  carregando?: boolean;
  enviando?: boolean;
}

const HORARIOS = [
  '09:00', '10:00', '11:00',
  '14:00', '15:00', '16:00', '17:00', '18:00', '19:00',
];

/** Data de hoje no fuso local, no formato do input date (YYYY-MM-DD). */
export function hojeIso(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function horarioJaPassou(data: string, horario: string): boolean {
  if (data !== hojeIso()) return false;
  const [h, m] = horario.split(':').map(Number);
  const agora = new Date();
  return h < agora.getHours() || (h === agora.getHours() && m <= agora.getMinutes());
}

const Form = ({
  formData,
  onChange,
  onSubmit,
  onLimpar,
  nomeCliente,
  servicos = [],
  barbeiros = [],
  unidades = [],
  horariosOcupados = [],
  carregando = false,
  enviando = false,
}: FormProps) => {
  return (
    <section className="agendamento-secao">
      <form className="agendamento-formulario" onSubmit={onSubmit}>

        {nomeCliente && (
          <p className="agendamento-cliente">
            <i className="fa-solid fa-user"></i> Agendando como <strong>{nomeCliente}</strong>
          </p>
        )}

        {/* Unidade */}
        <div className="select-grupo">
          <label htmlFor="unidade" className="select-rotulo">Unidade</label>
          <div className="select-container">
            <i className="fa-solid fa-location-dot"></i>
            <select
              id="unidade"
              name="unidade"
              value={formData.unidade}
              onChange={onChange}
              required
              disabled={carregando}
            >
              <option value="">
                {carregando ? 'Carregando...' : 'Selecione a unidade'}
              </option>
              {!carregando && unidades.length === 0 && (
                <option disabled>Nenhuma unidade cadastrada</option>
              )}
              {unidades.map(u => (
                <option key={u.id} value={String(u.id)}>{u.nome}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Serviço */}
        <div className="select-grupo">
          <label htmlFor="servico" className="select-rotulo">Serviço</label>
          <div className="select-container">
            <i className="fa-solid fa-scissors"></i>
            <select
              id="servico"
              name="servico"
              value={formData.servico}
              onChange={onChange}
              required
              disabled={carregando}
            >
              <option value="">
                {carregando ? 'Carregando serviços...' : 'Selecione o serviço'}
              </option>
              {!carregando && servicos.length === 0 && (
                <option disabled>Nenhum serviço cadastrado</option>
              )}
              {servicos.map(s => (
                <option key={s.id} value={String(s.id)}>
                  {s.nome} — R$ {s.preco.toFixed(2).replace('.', ',')}{s.duracao ? ` (${s.duracao} min)` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Barbeiro */}
        <div className="select-grupo">
          <label htmlFor="barbeiro" className="select-rotulo">Barbeiro</label>
          <div className="select-container">
            <i className="fa-solid fa-user-tag"></i>
            <select
              id="barbeiro"
              name="barbeiro"
              value={formData.barbeiro}
              onChange={onChange}
              required
              disabled={carregando}
            >
              <option value="">
                {carregando ? 'Carregando...' : 'Selecione o barbeiro'}
              </option>
              {!carregando && barbeiros.length === 0 && (
                <option disabled>Nenhum barbeiro cadastrado</option>
              )}
              {barbeiros.map(b => (
                <option key={b.id} value={String(b.id)}>{b.nome}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Data */}
        <div className="select-grupo">
          <label htmlFor="data" className="select-rotulo">Data</label>
          <div className="select-container">
            <i className="fa-solid fa-calendar-days"></i>
            <input
              type="date"
              id="data"
              name="data"
              min={hojeIso()}
              value={formData.data}
              onChange={onChange}
              required
            />
          </div>
        </div>

        {/* Horário */}
        <div className="select-grupo">
          <label htmlFor="horario" className="select-rotulo">Horário</label>
          <div className="select-container">
            <i className="fa-solid fa-clock"></i>
            <select
              id="horario"
              name="horario"
              value={formData.horario}
              onChange={onChange}
              required
            >
              <option value="">
                {formData.barbeiro && formData.data ? 'Selecione o horário' : 'Escolha barbeiro e data primeiro'}
              </option>
              {HORARIOS.map(h => {
                const ocupado = horariosOcupados.includes(h);
                const passou = horarioJaPassou(formData.data, h);
                return (
                  <option key={h} value={h} disabled={ocupado || passou}>
                    {h}{ocupado ? ' — indisponível' : passou ? ' — encerrado' : ''}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* Observações */}
        <div className="input-grupo observacoes">
          <label htmlFor="observacoes" className="input-rotulo">Observações</label>
          <div className="input-container">
            <input
              type="text"
              id="observacoes"
              name="observacoes"
              value={formData.observacoes}
              onChange={onChange}
              maxLength={500}
              placeholder="Alguma preferência ou observação"
            />
          </div>
        </div>

        <button type="submit" className="botao-confirmar" disabled={enviando}>
          {enviando ? 'Confirmando...' : 'Confirmar Agendamento'}
        </button>

        <button type="button" className="botao-limpar" onClick={onLimpar}>
          Limpar Formulário
        </button>

      </form>
    </section>
  );
};

export default Form;
