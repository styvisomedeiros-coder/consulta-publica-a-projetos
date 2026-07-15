import { useState, useEffect } from "react";
import { Search, LogOut, ChevronRight, Eye, Edit3, Activity, Users, FileText, Building2, BookOpen, Leaf, Music, Dumbbell, Plus, ArrowLeft, CheckCircle, AlertCircle, Clock, XCircle } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type TipoUsuario = "cidadao" | "admin";
type Screen =
  | "escolher" | "login_cidadao" | "login_admin"
  | "menu_cidadao" | "menu_admin"
  | "projetos_lista" | "buscar" | "secretarias" | "obras"
  | "projeto_detalhe" | "admin_cadastrar" | "admin_gerenciar"
  | "admin_status" | "admin_atualizar" | "confirmar" | "fim";

interface Atualizacao { data: string; texto: string; status: string; }
interface Secretaria { chave: string; nome: string; icone: React.ReactNode; cor: string; }
interface AdminUser { user: string; senha: string; nome: string; cargo: string; secretaria: Secretaria; }

interface Projeto {
  id: number;
  nome: string; descricao: string; categoria: string;
  bairro: string; localizacao: string;
  secretaria: Secretaria; responsavel: AdminUser;
  orcamento: number; dataInicio: string; previsaoConclusao: string;
  beneficiados: string; status: string; percentual: number;
  historico: Atualizacao[];
}

interface Session {
  tipo: TipoUsuario;
  nome: string;
  secretariaChave?: string;
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const SECRETARIAS: Record<string, Secretaria> = {
  educacao:      { chave: "educacao",      nome: "Secretaria de Educação e Cultura",  icone: <BookOpen size={16} />,   cor: "#1a6fc4" },
  saude:         { chave: "saude",         nome: "Secretaria de Saúde",               icone: <Plus size={16} />,       cor: "#1a9e5f" },
  infraestrutura:{ chave: "infraestrutura",nome: "Secretaria de Infraestrutura",      icone: <Building2 size={16} />,  cor: "#c48a1a" },
  meio_ambiente: { chave: "meio_ambiente", nome: "Secretaria de Meio Ambiente",       icone: <Leaf size={16} />,       cor: "#1a9e9e" },
  cultura:       { chave: "cultura",       nome: "Secretaria de Cultura",             icone: <Music size={16} />,      cor: "#7a3ec4" },
  esporte:       { chave: "esporte",       nome: "Secretaria de Esporte",             icone: <Dumbbell size={16} />,   cor: "#c43a1a" },
};

const fmtMoeda = (v: number) =>
  "R$ " + v.toLocaleString("pt-BR", { minimumFractionDigits: 2 });

// ─── API (backend Flask) ───────────────────────────────────────────────────────
// Em desenvolvimento, o Vite encaminha /api para http://localhost:5000 (ver vite.config.ts).
// Em produção, o próprio Flask serve o frontend, então /api é relativo ao mesmo host.

async function apiFetch(path: string, options?: RequestInit) {
  const res = await fetch(`/api${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  let data: any = null;
  try { data = await res.json(); } catch { /* resposta sem corpo JSON */ }
  if (!res.ok) {
    throw new Error(data?.erro || `Erro ao comunicar com o servidor (${res.status}).`);
  }
  return data;
}

// Converte o projeto retornado pelo backend para o formato usado nas telas,
// mantendo os ícones/cores reais das secretarias definidas localmente.
function mapProjetoDoBackend(p: any): Projeto {
  const secretaria = SECRETARIAS[p.secretaria?.chave] ?? {
    chave: p.secretaria?.chave ?? "",
    nome: p.secretaria?.nome ?? "",
    icone: <Building2 size={16} />,
    cor: "#6c757d",
  };
  return {
    id: p.id,
    nome: p.nome,
    descricao: p.descricao,
    categoria: p.categoria,
    bairro: p.bairro,
    localizacao: p.localizacao,
    secretaria,
    responsavel: { user: "", senha: "", nome: p.responsavel?.nome ?? "", cargo: p.responsavel?.cargo ?? "", secretaria },
    orcamento: p.orcamento,
    dataInicio: p.dataInicio,
    previsaoConclusao: p.previsaoConclusao,
    beneficiados: p.beneficiados,
    status: p.status,
    percentual: p.percentual,
    historico: p.historico ?? [],
  };
}

// ─── Status helpers ────────────────────────────────────────────────────────────

const STATUS_COLORS: Record<string, string> = {
  "Pendente":    "#6c757d",
  "Em andamento":"#0078d7",
  "Concluído":   "#198754",
  "Atrasado":    "#dc3545",
};

function StatusBadge({ status }: { status: string }) {
  const color = STATUS_COLORS[status] ?? "#6c757d";
  const Icon = status === "Concluído" ? CheckCircle : status === "Atrasado" ? XCircle : status === "Em andamento" ? Activity : Clock;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, background: color + "18", color, border: `1px solid ${color}40`, borderRadius: 4, padding: "2px 8px", fontSize: 11, fontWeight: 600 }}>
      <Icon size={11} /> {status}
    </span>
  );
}

// ─── Layout primitives ────────────────────────────────────────────────────────

function Header({ session, onLogout }: { session: Session | null; onLogout: () => void }) {
  return (
    <header style={{ background: "#1b5e9e", borderBottom: "3px solid #155190" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 16px", display: "flex", alignItems: "center", justifyContent: "space-between", height: 52 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ background: "#fff", borderRadius: 4, padding: "3px 6px", fontWeight: 900, fontSize: 12, color: "#1b5e9e", letterSpacing: 0.5 }}>ERP</div>
          <span style={{ color: "#fff", fontWeight: 700, fontSize: 14, letterSpacing: 0.3 }}>Sistema de Transparência Pública</span>
        </div>
        {session && (
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ color: "#cce0f8", fontSize: 12 }}>
              {session.tipo === "admin" ? "🛡 " : "👤 "}{session.nome}
            </span>
            <button onClick={onLogout} style={{ display: "flex", alignItems: "center", gap: 5, background: "rgba(255,255,255,0.15)", border: "1px solid rgba(255,255,255,0.3)", color: "#fff", borderRadius: 4, padding: "4px 10px", fontSize: 12, cursor: "pointer" }}>
              <LogOut size={12} /> Sair
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

function Breadcrumb({ items }: { items: string[] }) {
  return (
    <div style={{ background: "#f4f6f9", borderBottom: "1px solid #dee2e6", padding: "6px 0" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 16px", display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: "#6c757d" }}>
        {items.map((item, i) => (
          <span key={i} style={{ display: "flex", alignItems: "center", gap: 4 }}>
            {i > 0 && <ChevronRight size={11} />}
            <span style={{ color: i === items.length - 1 ? "#333" : "#1b5e9e", fontWeight: i === items.length - 1 ? 600 : 400 }}>{item}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function Card({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{ background: "#fff", border: "1px solid #dee2e6", borderRadius: 6, ...style }}>
      {children}
    </div>
  );
}

function SectionTitle({ title, code }: { title: string; code?: string }) {
  return (
    <div style={{ borderBottom: "1px solid #dee2e6", padding: "14px 20px 12px", display: "flex", alignItems: "baseline", gap: 10 }}>
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#212529" }}>{title}</h2>
      {code && <span style={{ fontSize: 10, color: "#adb5bd", background: "#f8f9fa", border: "1px solid #dee2e6", borderRadius: 3, padding: "1px 5px" }}>Tela {code}</span>}
    </div>
  );
}

function Btn({ children, onClick, variant = "primary", size = "md", style }: {
  children: React.ReactNode; onClick?: () => void;
  variant?: "primary" | "secondary" | "success" | "danger" | "outline";
  size?: "sm" | "md";
  style?: React.CSSProperties;
}) {
  const colors = {
    primary:   { bg: "#1b5e9e", border: "#155190", text: "#fff", hbg: "#155190" },
    secondary: { bg: "#6c757d", border: "#5a6268", text: "#fff", hbg: "#5a6268" },
    success:   { bg: "#198754", border: "#146c43", text: "#fff", hbg: "#146c43" },
    danger:    { bg: "#dc3545", border: "#b02a37", text: "#fff", hbg: "#b02a37" },
    outline:   { bg: "#fff",    border: "#ced4da", text: "#495057", hbg: "#f8f9fa" },
  };
  const c = colors[variant];
  const pad = size === "sm" ? "4px 10px" : "7px 16px";
  const fs = size === "sm" ? 12 : 13;
  return (
    <button
      onClick={onClick}
      style={{ background: c.bg, border: `1px solid ${c.border}`, color: c.text, borderRadius: 4, padding: pad, fontSize: fs, fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 5, ...style }}
      onMouseEnter={e => (e.currentTarget.style.background = c.hbg)}
      onMouseLeave={e => (e.currentTarget.style.background = c.bg)}
    >
      {children}
    </button>
  );
}

function FormField({ label, children, required }: { label: string; children: React.ReactNode; required?: boolean }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#495057", marginBottom: 4 }}>
        {label}{required && <span style={{ color: "#dc3545", marginLeft: 2 }}>*</span>}
      </label>
      {children}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%", boxSizing: "border-box",
  border: "1px solid #ced4da", borderRadius: 4,
  padding: "6px 10px", fontSize: 13, color: "#212529",
  background: "#fff", outline: "none",
};

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} style={{ ...inputStyle, ...props.style }} />;
}

function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} style={{ ...inputStyle, ...props.style }}>{props.children}</select>;
}

function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} style={{ ...inputStyle, ...props.style }} />;
}

// ─── Screens ──────────────────────────────────────────────────────────────────

function EscolherTipoScreen({ onEscolher }: { onEscolher: (tipo: TipoUsuario) => void }) {
  return (
    <>
      <Breadcrumb items={["Início", "Escolha o Perfil de Acesso"]} />
      <div style={{ maxWidth: 600, margin: "40px auto", padding: "0 16px" }}>
        <Card>
          <SectionTitle title="Consulta Pública de Projetos" code="01" />
          <div style={{ padding: 24 }}>
            <p style={{ fontSize: 13, color: "#6c757d", marginBottom: 24, marginTop: 0 }}>
              Selecione o tipo de acesso para prosseguir com o login:
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <button
                onClick={() => onEscolher("cidadao")}
                style={{ background: "#f8f9fa", border: "2px solid #dee2e6", borderRadius: 6, padding: "24px 16px", cursor: "pointer", textAlign: "center", transition: "border-color 0.15s" }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = "#1b5e9e")}
                onMouseLeave={e => (e.currentTarget.style.borderColor = "#dee2e6")}
              >
                <Users size={36} color="#1b5e9e" style={{ display: "block", margin: "0 auto 12px" }} />
                <div style={{ fontSize: 15, fontWeight: 700, color: "#212529", marginBottom: 4 }}>Cidadão</div>
                <div style={{ fontSize: 11, color: "#6c757d" }}>Consulte projetos e obras públicas</div>
              </button>
              <button
                onClick={() => onEscolher("admin")}
                style={{ background: "#f8f9fa", border: "2px solid #dee2e6", borderRadius: 6, padding: "24px 16px", cursor: "pointer", textAlign: "center", transition: "border-color 0.15s" }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = "#155190")}
                onMouseLeave={e => (e.currentTarget.style.borderColor = "#dee2e6")}
              >
                <Building2 size={36} color="#155190" style={{ display: "block", margin: "0 auto 12px" }} />
                <div style={{ fontSize: 15, fontWeight: 700, color: "#212529", marginBottom: 4 }}>Administrador</div>
                <div style={{ fontSize: 11, color: "#6c757d" }}>Cadastre e gerencie projetos</div>
              </button>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}

function LoginScreen({ tipo, onLogin, onVoltar }: { tipo: TipoUsuario; onLogin: (user: string, senha: string, nome?: string) => Promise<string | null>; onVoltar: () => void }) {
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [nome, setNome] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    const result = await onLogin(usuario, senha, nome);
    setEnviando(false);
    if (result) setErro(result);
  };

  const isAdmin = tipo === "admin";

  return (
    <>
      <Breadcrumb items={["Início", isAdmin ? "Login Administrador" : "Login Cidadão"]} />
      <div style={{ maxWidth: 440, margin: "40px auto", padding: "0 16px" }}>
        <Card>
          <SectionTitle title={isAdmin ? "Login do Administrador" : "Login do Cidadão"} code={isAdmin ? "03A" : "03"} />
          <div style={{ padding: 24 }}>
            {isAdmin && (
              <div style={{ background: "#fff3cd", border: "1px solid #ffc107", borderRadius: 4, padding: "8px 12px", fontSize: 11, color: "#664d03", marginBottom: 16 }}>
                <strong>Credenciais de teste:</strong> usuário <code>adm_educacao</code> / senha <code>123</code>
              </div>
            )}
            {erro && (
              <div style={{ background: "#f8d7da", border: "1px solid #f5c2c7", borderRadius: 4, padding: "8px 12px", fontSize: 12, color: "#842029", marginBottom: 16, display: "flex", alignItems: "center", gap: 6 }}>
                <AlertCircle size={13} /> {erro}
              </div>
            )}
            <form onSubmit={handleSubmit}>
              {!isAdmin && (
                <FormField label="Nome (opcional)">
                  <Input value={nome} onChange={e => setNome(e.target.value)} placeholder="Seu nome" />
                </FormField>
              )}
              <FormField label="Usuário" required>
                <Input value={usuario} onChange={e => setUsuario(e.target.value)} placeholder={isAdmin ? "adm_educacao" : "Digite seu usuário"} required />
              </FormField>
              <FormField label="Senha" required>
                <Input type="password" value={senha} onChange={e => setSenha(e.target.value)} placeholder="••••••••" required />
              </FormField>
              <div style={{ display: "flex", gap: 8, marginTop: 20 }}>
                <Btn type="submit" as="button" variant="primary" style={{ flex: 1, opacity: enviando ? 0.7 : 1 }}>{enviando ? "Entrando..." : "Entrar"}</Btn>
                <Btn variant="outline" onClick={onVoltar}>Voltar</Btn>
              </div>
            </form>
          </div>
        </Card>
      </div>
    </>
  );
}

function MenuCidadaoScreen({ session, onNav }: { session: Session; onNav: (s: Screen) => void }) {
  const itens = [
    { screen: "projetos_lista" as Screen, label: "Consultar Projetos", desc: "Veja todos os projetos cadastrados no município", icon: <FileText size={20} color="#1b5e9e" /> },
    { screen: "buscar" as Screen,         label: "Buscar Projeto",      desc: "Pesquise por nome, bairro ou secretaria",        icon: <Search size={20} color="#1b5e9e" /> },
    { screen: "secretarias" as Screen,    label: "Consultar Secretarias",desc: "Veja projetos agrupados por secretaria",         icon: <Building2 size={20} color="#1b5e9e" /> },
    { screen: "obras" as Screen,          label: "Acompanhar Obras",    desc: "Obras em andamento com percentual de execução",  icon: <Activity size={20} color="#1b5e9e" /> },
  ];
  return (
    <>
      <Breadcrumb items={["Início", "Menu do Cidadão"]} />
      <div style={{ maxWidth: 700, margin: "30px auto", padding: "0 16px" }}>
        <Card>
          <SectionTitle title="Menu do Cidadão" code="04" />
          <div style={{ padding: 20 }}>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: "#6c757d" }}>Bem-vindo, <strong>{session.nome}</strong>. Selecione uma opção:</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {itens.map(item => (
                <button key={item.screen} onClick={() => onNav(item.screen)}
                  style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "14px 16px", background: "#f8f9fa", border: "1px solid #dee2e6", borderRadius: 6, cursor: "pointer", textAlign: "left" }}
                  onMouseEnter={e => { e.currentTarget.style.background = "#e8f0fb"; e.currentTarget.style.borderColor = "#1b5e9e"; }}
                  onMouseLeave={e => { e.currentTarget.style.background = "#f8f9fa"; e.currentTarget.style.borderColor = "#dee2e6"; }}>
                  <div style={{ marginTop: 2, flexShrink: 0 }}>{item.icon}</div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#212529", marginBottom: 2 }}>{item.label}</div>
                    <div style={{ fontSize: 11, color: "#6c757d" }}>{item.desc}</div>
                  </div>
                  <ChevronRight size={14} color="#adb5bd" style={{ marginLeft: "auto", flexShrink: 0, alignSelf: "center" }} />
                </button>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}

function MenuAdminScreen({ session, onNav, adminUser }: { session: Session; onNav: (s: Screen) => void; adminUser: AdminUser }) {
  const itens = [
    { screen: "admin_cadastrar" as Screen, label: "Cadastrar Projeto",  desc: "Adicionar novo projeto da secretaria",           icon: <Plus size={20} color="#155190" /> },
    { screen: "admin_gerenciar" as Screen, label: "Atualizar Projeto",  desc: "Editar dados de projetos existentes",            icon: <Edit3 size={20} color="#155190" /> },
    { screen: "admin_status" as Screen,    label: "Alterar Status",     desc: "Alterar status e percentual de execução",        icon: <Activity size={20} color="#155190" /> },
  ];
  return (
    <>
      <Breadcrumb items={["Início", "Menu do Administrador"]} />
      <div style={{ maxWidth: 700, margin: "30px auto", padding: "0 16px" }}>
        <Card>
          <SectionTitle title="Menu do Administrador" code="04A" />
          <div style={{ padding: 20 }}>
            <div style={{ background: "#e8f0fb", border: "1px solid #b6cef2", borderRadius: 4, padding: "10px 14px", marginBottom: 16, fontSize: 12, color: "#1b5e9e" }}>
              <strong>{adminUser.nome}</strong> — {adminUser.cargo} · <em>{adminUser.secretaria.nome}</em>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {itens.map(item => (
                <button key={item.screen} onClick={() => onNav(item.screen)}
                  style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", background: "#f8f9fa", border: "1px solid #dee2e6", borderRadius: 6, cursor: "pointer", textAlign: "left" }}
                  onMouseEnter={e => { e.currentTarget.style.background = "#e8f0fb"; e.currentTarget.style.borderColor = "#1b5e9e"; }}
                  onMouseLeave={e => { e.currentTarget.style.background = "#f8f9fa"; e.currentTarget.style.borderColor = "#dee2e6"; }}>
                  <div style={{ flexShrink: 0 }}>{item.icon}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#212529", marginBottom: 2 }}>{item.label}</div>
                    <div style={{ fontSize: 11, color: "#6c757d" }}>{item.desc}</div>
                  </div>
                  <ChevronRight size={14} color="#adb5bd" />
                </button>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}

function ProjetosListaScreen({ projetos, onVerDetalhe, onVoltar }: { projetos: Projeto[]; onVerDetalhe: (id: number) => void; onVoltar: () => void }) {
  const [filtroSec, setFiltroSec] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("");

  const filtrados = projetos.filter(p =>
    (!filtroSec || p.secretaria.chave === filtroSec) &&
    (!filtroStatus || p.status === filtroStatus)
  );

  return (
    <>
      <Breadcrumb items={["Início", "Menu do Cidadão", "Consultar Projetos"]} />
      <div style={{ maxWidth: 1000, margin: "24px auto", padding: "0 16px" }}>
        <Card>
          <SectionTitle title="Consultar Projetos" code="04.1" />
          {/* Filtros */}
          <div style={{ padding: "12px 20px", background: "#f8f9fa", borderBottom: "1px solid #dee2e6", display: "flex", gap: 12, alignItems: "flex-end", flexWrap: "wrap" }}>
            <div style={{ flex: "1 1 200px" }}>
              <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#495057", marginBottom: 3 }}>Secretaria</label>
              <Select value={filtroSec} onChange={e => setFiltroSec(e.target.value)}>
                <option value="">Todas as secretarias</option>
                {Object.values(SECRETARIAS).map(s => <option key={s.chave} value={s.chave}>{s.nome}</option>)}
              </Select>
            </div>
            <div style={{ flex: "1 1 180px" }}>
              <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#495057", marginBottom: 3 }}>Status</label>
              <Select value={filtroStatus} onChange={e => setFiltroStatus(e.target.value)}>
                <option value="">Todos os status</option>
                {["Pendente","Em andamento","Concluído","Atrasado"].map(s => <option key={s}>{s}</option>)}
              </Select>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <Btn variant="outline" onClick={() => { setFiltroSec(""); setFiltroStatus(""); }}>↺ Limpar</Btn>
              <Btn variant="primary"><Search size={13} /> Pesquisar</Btn>
            </div>
          </div>
          {/* Tabela */}
          <div style={{ padding: 20 }}>
            <div style={{ marginBottom: 8, fontSize: 12, color: "#6c757d" }}>Lista de projetos {filtrados.length > 0 ? `— ${filtrados.length} registro(s)` : ""}</div>
            <div style={{ border: "1px solid #dee2e6", borderRadius: 4, overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr style={{ background: "#f8f9fa", borderBottom: "2px solid #dee2e6" }}>
                    {["Nº","Nome do Projeto","Secretaria","Bairro","Status","Orçamento","Ações"].map(h => (
                      <th key={h} style={{ padding: "9px 12px", textAlign: "left", fontWeight: 700, color: "#495057", fontSize: 11, whiteSpace: "nowrap" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtrados.length === 0 && (
                    <tr><td colSpan={7} style={{ textAlign: "center", padding: 24, color: "#6c757d", fontSize: 12 }}>Nenhum projeto encontrado para os filtros selecionados.</td></tr>
                  )}
                  {filtrados.map((p, i) => (
                    <tr key={p.id} style={{ background: i % 2 === 1 ? "#f8f9fa" : "#fff", borderBottom: "1px solid #dee2e6" }}>
                      <td style={{ padding: "9px 12px", color: "#6c757d", fontFamily: "monospace" }}>{String(p.id).padStart(4,"0")}</td>
                      <td style={{ padding: "9px 12px", fontWeight: 600, color: "#212529" }}>{p.nome}</td>
                      <td style={{ padding: "9px 12px", color: "#495057" }}>{p.secretaria.nome.replace("Secretaria de ","")}</td>
                      <td style={{ padding: "9px 12px", color: "#495057" }}>{p.bairro}</td>
                      <td style={{ padding: "9px 12px" }}><StatusBadge status={p.status} /></td>
                      <td style={{ padding: "9px 12px", color: "#495057", fontFamily: "monospace", fontSize: 11 }}>{fmtMoeda(p.orcamento)}</td>
                      <td style={{ padding: "9px 12px" }}>
                        <Btn size="sm" variant="outline" onClick={() => onVerDetalhe(p.id)}>
                          <Eye size={12} /> Detalhe
                        </Btn>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div style={{ padding: "0 20px 16px", display: "flex", justifyContent: "flex-end" }}>
            <Btn variant="outline" onClick={onVoltar}><ArrowLeft size={13} /> Voltar</Btn>
          </div>
        </Card>
      </div>
    </>
  );
}

function BuscarScreen({ projetos, onVerDetalhe, onVoltar }: { projetos: Projeto[]; onVerDetalhe: (id: number) => void; onVoltar: () => void }) {
  const [termo, setTermo] = useState("");
  const [buscado, setBuscado] = useState(false);

  const resultados = buscado
    ? projetos.filter(p =>
        p.nome.toLowerCase().includes(termo.toLowerCase()) ||
        p.bairro.toLowerCase().includes(termo.toLowerCase()) ||
        p.secretaria.nome.toLowerCase().includes(termo.toLowerCase())
      )
    : [];

  return (
    <>
      <Breadcrumb items={["Início", "Menu do Cidadão", "Buscar Projeto"]} />
      <div style={{ maxWidth: 800, margin: "24px auto", padding: "0 16px" }}>
        <Card>
          <SectionTitle title="Buscar Projeto" code="04.2" />
          <div style={{ padding: 20 }}>
            <form onSubmit={e => { e.preventDefault(); setBuscado(true); }} style={{ display: "flex", gap: 8, marginBottom: 20 }}>
              <Input value={termo} onChange={e => setTermo(e.target.value)} placeholder="Pesquise por nome, bairro ou secretaria..." style={{ flex: 1 }} />
              <Btn variant="primary"><Search size={13} /> Buscar</Btn>
              <Btn variant="outline" onClick={onVoltar}><ArrowLeft size={13} /> Voltar</Btn>
            </form>
            {buscado && (
              <>
                <div style={{ fontSize: 12, color: "#6c757d", marginBottom: 10 }}>{resultados.length} resultado(s) para "{termo}"</div>
                {resultados.length === 0 ? (
                  <div style={{ textAlign: "center", padding: 24, color: "#6c757d", fontSize: 13 }}>Nenhum projeto encontrado.</div>
                ) : (
                  <div style={{ border: "1px solid #dee2e6", borderRadius: 4, overflow: "hidden" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                      <thead>
                        <tr style={{ background: "#f8f9fa", borderBottom: "2px solid #dee2e6" }}>
                          {["Nº","Nome","Bairro","Secretaria","Status","Ações"].map(h => (
                            <th key={h} style={{ padding: "9px 12px", textAlign: "left", fontWeight: 700, color: "#495057", fontSize: 11 }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {resultados.map((p, i) => (
                          <tr key={p.id} style={{ background: i % 2 === 1 ? "#f8f9fa" : "#fff", borderBottom: "1px solid #dee2e6" }}>
                            <td style={{ padding: "9px 12px", color: "#6c757d", fontFamily: "monospace" }}>{String(p.id).padStart(4,"0")}</td>
                            <td style={{ padding: "9px 12px", fontWeight: 600 }}>{p.nome}</td>
                            <td style={{ padding: "9px 12px" }}>{p.bairro}</td>
                            <td style={{ padding: "9px 12px" }}>{p.secretaria.nome.replace("Secretaria de ","")}</td>
                            <td style={{ padding: "9px 12px" }}><StatusBadge status={p.status} /></td>
                            <td style={{ padding: "9px 12px" }}>
                              <Btn size="sm" variant="outline" onClick={() => onVerDetalhe(p.id)}><Eye size={12} /> Ver</Btn>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </div>
        </Card>
      </div>
    </>
  );
}

function SecretariasScreen({ projetos, onVoltar }: { projetos: Projeto[]; onVoltar: () => void }) {
  const contagem: Record<string, number> = {};
  projetos.forEach(p => { contagem[p.secretaria.chave] = (contagem[p.secretaria.chave] ?? 0) + 1; });

  return (
    <>
      <Breadcrumb items={["Início", "Menu do Cidadão", "Consultar Secretarias"]} />
      <div style={{ maxWidth: 700, margin: "24px auto", padding: "0 16px" }}>
        <Card>
          <SectionTitle title="Consultar Secretarias" code="04.3" />
          <div style={{ padding: 20 }}>
            <div style={{ border: "1px solid #dee2e6", borderRadius: 4, overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr style={{ background: "#f8f9fa", borderBottom: "2px solid #dee2e6" }}>
                    {["Secretaria","Projetos Cadastrados","Situação"].map(h => (
                      <th key={h} style={{ padding: "9px 12px", textAlign: "left", fontWeight: 700, color: "#495057", fontSize: 11 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Object.values(SECRETARIAS).map((s, i) => (
                    <tr key={s.chave} style={{ background: i % 2 === 1 ? "#f8f9fa" : "#fff", borderBottom: "1px solid #dee2e6" }}>
                      <td style={{ padding: "10px 12px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span style={{ color: s.cor }}>{s.icone}</span>
                          <span style={{ fontWeight: 600, color: "#212529" }}>{s.nome}</span>
                        </div>
                      </td>
                      <td style={{ padding: "10px 12px", textAlign: "center" }}>
                        <span style={{ background: "#e8f0fb", color: "#1b5e9e", fontWeight: 700, borderRadius: 10, padding: "2px 10px", fontSize: 12 }}>
                          {contagem[s.chave] ?? 0}
                        </span>
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        <span style={{ fontSize: 11, color: "#198754" }}>● Ativa</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ marginTop: 16, display: "flex", justifyContent: "flex-end" }}>
              <Btn variant="outline" onClick={onVoltar}><ArrowLeft size={13} /> Voltar</Btn>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}

function ObrasScreen({ projetos, onVerDetalhe, onVoltar }: { projetos: Projeto[]; onVerDetalhe: (id: number) => void; onVoltar: () => void }) {
  const obras = projetos.filter(p => p.status === "Em andamento");
  return (
    <>
      <Breadcrumb items={["Início", "Menu do Cidadão", "Acompanhar Obras"]} />
      <div style={{ maxWidth: 900, margin: "24px auto", padding: "0 16px" }}>
        <Card>
          <SectionTitle title="Acompanhar Obras" code="04.4" />
          <div style={{ padding: 20 }}>
            {obras.length === 0 ? (
              <div style={{ textAlign: "center", padding: 32, color: "#6c757d" }}>Nenhuma obra em andamento no momento.</div>
            ) : (
              <div style={{ border: "1px solid #dee2e6", borderRadius: 4, overflow: "hidden" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                  <thead>
                    <tr style={{ background: "#f8f9fa", borderBottom: "2px solid #dee2e6" }}>
                      {["Nº","Projeto","Bairro","Progresso","Previsão","Ações"].map(h => (
                        <th key={h} style={{ padding: "9px 12px", textAlign: "left", fontWeight: 700, color: "#495057", fontSize: 11 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {obras.map((p, i) => (
                      <tr key={p.id} style={{ background: i % 2 === 1 ? "#f8f9fa" : "#fff", borderBottom: "1px solid #dee2e6" }}>
                        <td style={{ padding: "10px 12px", fontFamily: "monospace", color: "#6c757d" }}>{String(p.id).padStart(4,"0")}</td>
                        <td style={{ padding: "10px 12px", fontWeight: 600, color: "#212529" }}>{p.nome}</td>
                        <td style={{ padding: "10px 12px", color: "#495057" }}>{p.bairro}</td>
                        <td style={{ padding: "10px 12px", minWidth: 150 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <div style={{ flex: 1, background: "#e9ecef", borderRadius: 4, height: 10, overflow: "hidden" }}>
                              <div style={{ width: `${p.percentual}%`, height: "100%", background: p.percentual >= 80 ? "#198754" : p.percentual >= 50 ? "#0d6efd" : "#ffc107", transition: "width 0.3s" }} />
                            </div>
                            <span style={{ fontSize: 11, fontWeight: 700, color: "#495057", minWidth: 32 }}>{p.percentual}%</span>
                          </div>
                        </td>
                        <td style={{ padding: "10px 12px", color: "#495057", fontSize: 11 }}>{p.previsaoConclusao}</td>
                        <td style={{ padding: "10px 12px" }}>
                          <Btn size="sm" variant="outline" onClick={() => onVerDetalhe(p.id)}><Eye size={12} /> Ver</Btn>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div style={{ marginTop: 16, display: "flex", justifyContent: "flex-end" }}>
              <Btn variant="outline" onClick={onVoltar}><ArrowLeft size={13} /> Voltar</Btn>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}

function ProjetoDetalheScreen({ projeto, onVoltar }: { projeto: Projeto; onVoltar: () => void }) {
  return (
    <>
      <Breadcrumb items={["Início", "Projeto", projeto.nome]} />
      <div style={{ maxWidth: 800, margin: "24px auto", padding: "0 16px" }}>
        <Card>
          <SectionTitle title={`Projeto: ${projeto.nome}`} code="05" />
          <div style={{ padding: 20, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
            {/* Coluna 1 */}
            <div>
              <h4 style={{ margin: "0 0 10px", fontSize: 12, color: "#6c757d", textTransform: "uppercase", letterSpacing: 0.5 }}>Informações Gerais</h4>
              {[
                ["Categoria", projeto.categoria],
                ["Bairro", projeto.bairro],
                ["Localização", projeto.localizacao],
                ["Beneficiados", projeto.beneficiados],
                ["Secretaria", projeto.secretaria.nome],
                ["Responsável", projeto.responsavel.nome],
              ].map(([k, v]) => (
                <div key={k} style={{ display: "flex", borderBottom: "1px solid #f0f0f0", padding: "7px 0", fontSize: 12 }}>
                  <span style={{ width: 120, color: "#6c757d", fontWeight: 600, flexShrink: 0 }}>{k}:</span>
                  <span style={{ color: "#212529" }}>{v}</span>
                </div>
              ))}
            </div>
            {/* Coluna 2 */}
            <div>
              <h4 style={{ margin: "0 0 10px", fontSize: 12, color: "#6c757d", textTransform: "uppercase", letterSpacing: 0.5 }}>Execução</h4>
              <div style={{ display: "flex", borderBottom: "1px solid #f0f0f0", padding: "7px 0", fontSize: 12 }}>
                <span style={{ width: 130, color: "#6c757d", fontWeight: 600, flexShrink: 0 }}>Status:</span>
                <StatusBadge status={projeto.status} />
              </div>
              {[
                ["Orçamento", fmtMoeda(projeto.orcamento)],
                ["Data de Início", projeto.dataInicio],
                ["Previsão", projeto.previsaoConclusao],
              ].map(([k, v]) => (
                <div key={k} style={{ display: "flex", borderBottom: "1px solid #f0f0f0", padding: "7px 0", fontSize: 12 }}>
                  <span style={{ width: 130, color: "#6c757d", fontWeight: 600, flexShrink: 0 }}>{k}:</span>
                  <span style={{ color: "#212529" }}>{v}</span>
                </div>
              ))}
              <div style={{ padding: "10px 0" }}>
                <div style={{ fontSize: 12, color: "#6c757d", fontWeight: 600, marginBottom: 6 }}>Execução: {projeto.percentual}%</div>
                <div style={{ background: "#e9ecef", borderRadius: 4, height: 14, overflow: "hidden" }}>
                  <div style={{ width: `${projeto.percentual}%`, height: "100%", background: projeto.percentual >= 80 ? "#198754" : "#0d6efd" }} />
                </div>
              </div>
            </div>
            {/* Descrição */}
            <div style={{ gridColumn: "1 / -1" }}>
              <h4 style={{ margin: "0 0 6px", fontSize: 12, color: "#6c757d", textTransform: "uppercase", letterSpacing: 0.5 }}>Descrição</h4>
              <p style={{ margin: 0, fontSize: 12, color: "#212529", background: "#f8f9fa", padding: 10, borderRadius: 4, border: "1px solid #dee2e6" }}>{projeto.descricao}</p>
            </div>
            {/* Histórico */}
            <div style={{ gridColumn: "1 / -1" }}>
              <h4 style={{ margin: "0 0 8px", fontSize: 12, color: "#6c757d", textTransform: "uppercase", letterSpacing: 0.5 }}>Histórico de Atualizações</h4>
              <div style={{ border: "1px solid #dee2e6", borderRadius: 4, overflow: "hidden" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
                  <thead>
                    <tr style={{ background: "#f8f9fa", borderBottom: "1px solid #dee2e6" }}>
                      {["Data","Descrição","Status"].map(h => <th key={h} style={{ padding: "7px 12px", textAlign: "left", fontWeight: 700, color: "#495057" }}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {projeto.historico.map((h, i) => (
                      <tr key={i} style={{ borderBottom: "1px solid #dee2e6", background: i % 2 ? "#f8f9fa" : "#fff" }}>
                        <td style={{ padding: "7px 12px", whiteSpace: "nowrap", color: "#6c757d" }}>{h.data}</td>
                        <td style={{ padding: "7px 12px", color: "#212529" }}>{h.texto}</td>
                        <td style={{ padding: "7px 12px" }}><StatusBadge status={h.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          <div style={{ padding: "0 20px 16px", display: "flex", justifyContent: "flex-end" }}>
            <Btn variant="outline" onClick={onVoltar}><ArrowLeft size={13} /> Voltar</Btn>
          </div>
        </Card>
      </div>
    </>
  );
}

function AdminCadastrarScreen({ adminUser, onSalvar, onVoltar }: { adminUser: AdminUser; onSalvar: (p: Omit<Projeto, "id" | "status" | "percentual" | "historico">) => void; onVoltar: () => void }) {
  const [form, setForm] = useState({ nome: "", descricao: "", categoria: "Reforma", bairro: "", localizacao: "", orcamento: "", dataInicio: "", previsaoConclusao: "", beneficiados: "" });
  const [erro, setErro] = useState<string | null>(null);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const orc = parseFloat(form.orcamento.replace(",", "."));
    if (isNaN(orc)) { setErro("Orçamento inválido."); return; }
    if (!form.nome || !form.bairro || !form.dataInicio || !form.previsaoConclusao) { setErro("Preencha todos os campos obrigatórios."); return; }
    onSalvar({ ...form, orcamento: orc, secretaria: adminUser.secretaria, responsavel: adminUser });
  };

  return (
    <>
      <Breadcrumb items={["Início", "Menu Admin", "Cadastrar Projeto"]} />
      <div style={{ maxWidth: 700, margin: "24px auto", padding: "0 16px" }}>
        <Card>
          <SectionTitle title="Cadastrar Projeto" code="06" />
          <div style={{ padding: 20 }}>
            {erro && <div style={{ background: "#f8d7da", border: "1px solid #f5c2c7", borderRadius: 4, padding: "8px 12px", fontSize: 12, color: "#842029", marginBottom: 14, display: "flex", alignItems: "center", gap: 6 }}><AlertCircle size={13} /> {erro}</div>}
            <div style={{ background: "#e8f0fb", border: "1px solid #b6cef2", borderRadius: 4, padding: "8px 12px", fontSize: 11, color: "#1b5e9e", marginBottom: 16 }}>
              Secretaria: <strong>{adminUser.secretaria.nome}</strong>
            </div>
            <form onSubmit={handleSubmit}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 20px" }}>
                <div style={{ gridColumn: "1 / -1" }}>
                  <FormField label="Nome do Projeto" required><Input value={form.nome} onChange={set("nome")} placeholder="Ex: Reforma da Escola Municipal" /></FormField>
                </div>
                <FormField label="Categoria" required>
                  <Select value={form.categoria} onChange={set("categoria")}>
                    {["Reforma","Construção","Manutenção","Programa Social","Infraestrutura","Saúde","Educação","Meio Ambiente"].map(c => <option key={c}>{c}</option>)}
                  </Select>
                </FormField>
                <FormField label="Bairro" required><Input value={form.bairro} onChange={set("bairro")} placeholder="Ex: Centro" /></FormField>
                <FormField label="Localização"><Input value={form.localizacao} onChange={set("localizacao")} placeholder="Ex: Rua das Flores, 123" /></FormField>
                <FormField label="Orçamento Previsto (R$)" required><Input value={form.orcamento} onChange={set("orcamento")} placeholder="Ex: 1500000.00" /></FormField>
                <FormField label="Data de Início" required><Input type="date" value={form.dataInicio} onChange={set("dataInicio")} /></FormField>
                <FormField label="Previsão de Conclusão" required><Input type="date" value={form.previsaoConclusao} onChange={set("previsaoConclusao")} /></FormField>
                <FormField label="Beneficiados"><Input value={form.beneficiados} onChange={set("beneficiados")} placeholder="Ex: Cerca de 500 alunos" /></FormField>
                <div style={{ gridColumn: "1 / -1" }}>
                  <FormField label="Descrição"><Textarea value={form.descricao} onChange={set("descricao")} rows={3} placeholder="Descreva brevemente o projeto..." /></FormField>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 8, borderTop: "1px solid #dee2e6", paddingTop: 14 }}>
                <Btn variant="outline" onClick={onVoltar}><ArrowLeft size={13} /> Cancelar</Btn>
                <Btn variant="success"><CheckCircle size={13} /> Salvar Projeto</Btn>
              </div>
            </form>
          </div>
        </Card>
      </div>
    </>
  );
}

function AdminGerenciarScreen({ projetos, adminUser, onEditar, onVoltar }: { projetos: Projeto[]; adminUser: AdminUser; onEditar: (id: number) => void; onVoltar: () => void }) {
  const meus = projetos.filter(p => p.secretaria.chave === adminUser.secretaria.chave);
  return (
    <>
      <Breadcrumb items={["Início", "Menu Admin", "Atualizar Projeto"]} />
      <div style={{ maxWidth: 900, margin: "24px auto", padding: "0 16px" }}>
        <Card>
          <SectionTitle title="Gerenciar Projetos" code="05A" />
          <div style={{ padding: 20 }}>
            <div style={{ marginBottom: 10, fontSize: 12, color: "#6c757d" }}>{meus.length} projeto(s) da {adminUser.secretaria.nome}</div>
            <div style={{ border: "1px solid #dee2e6", borderRadius: 4, overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr style={{ background: "#f8f9fa", borderBottom: "2px solid #dee2e6" }}>
                    {["Nº","Projeto","Status","Orçamento","Ações"].map(h => (
                      <th key={h} style={{ padding: "9px 12px", textAlign: "left", fontWeight: 700, color: "#495057", fontSize: 11 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {meus.length === 0 && <tr><td colSpan={5} style={{ textAlign: "center", padding: 24, color: "#6c757d" }}>Nenhum projeto cadastrado.</td></tr>}
                  {meus.map((p, i) => (
                    <tr key={p.id} style={{ background: i % 2 === 1 ? "#f8f9fa" : "#fff", borderBottom: "1px solid #dee2e6" }}>
                      <td style={{ padding: "9px 12px", fontFamily: "monospace", color: "#6c757d" }}>{String(p.id).padStart(4,"0")}</td>
                      <td style={{ padding: "9px 12px", fontWeight: 600 }}>{p.nome}</td>
                      <td style={{ padding: "9px 12px" }}><StatusBadge status={p.status} /></td>
                      <td style={{ padding: "9px 12px", fontFamily: "monospace", fontSize: 11 }}>{fmtMoeda(p.orcamento)}</td>
                      <td style={{ padding: "9px 12px" }}>
                        <Btn size="sm" variant="outline" onClick={() => onEditar(p.id)}><Edit3 size={12} /> Editar</Btn>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ marginTop: 14, display: "flex", justifyContent: "flex-end" }}>
              <Btn variant="outline" onClick={onVoltar}><ArrowLeft size={13} /> Voltar</Btn>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}

function AdminStatusScreen({ projetos, adminUser, onSalvar, onVoltar }: { projetos: Projeto[]; adminUser: AdminUser; onSalvar: (id: number, status: string, pct: number, obs: string) => void; onVoltar: () => void }) {
  const meus = projetos.filter(p => p.secretaria.chave === adminUser.secretaria.chave);
  const [projetoId, setProjetoId] = useState<number | null>(meus[0]?.id ?? null);
  const [status, setStatus] = useState("Em andamento");
  const [pct, setPct] = useState(0);
  const [obs, setObs] = useState("");

  const projeto = meus.find(p => p.id === projetoId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projetoId) return;
    onSalvar(projetoId, status, pct, obs);
  };

  return (
    <>
      <Breadcrumb items={["Início", "Menu Admin", "Alterar Status"]} />
      <div style={{ maxWidth: 600, margin: "24px auto", padding: "0 16px" }}>
        <Card>
          <SectionTitle title="Alterar Status do Projeto" code="06" />
          <div style={{ padding: 20 }}>
            <form onSubmit={handleSubmit}>
              <FormField label="Selecione o Projeto" required>
                <Select value={projetoId ?? ""} onChange={e => setProjetoId(Number(e.target.value))}>
                  {meus.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
                </Select>
              </FormField>
              {projeto && (
                <div style={{ background: "#f8f9fa", border: "1px solid #dee2e6", borderRadius: 4, padding: "8px 12px", fontSize: 11, color: "#495057", marginBottom: 14 }}>
                  Status atual: <StatusBadge status={projeto.status} /> · Execução: <strong>{projeto.percentual}%</strong>
                </div>
              )}
              <FormField label="Novo Status" required>
                <Select value={status} onChange={e => setStatus(e.target.value)}>
                  {["Pendente","Em andamento","Concluído","Atrasado"].map(s => <option key={s}>{s}</option>)}
                </Select>
              </FormField>
              <FormField label={`Percentual de Execução: ${pct}%`} required>
                <input type="range" min={0} max={100} value={pct} onChange={e => setPct(Number(e.target.value))}
                  style={{ width: "100%", accentColor: "#1b5e9e" }} />
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#6c757d", marginTop: 2 }}>
                  <span>0%</span><span>50%</span><span>100%</span>
                </div>
              </FormField>
              <FormField label="Observação">
                <Textarea value={obs} onChange={e => setObs(e.target.value)} rows={2} placeholder="Descreva a atualização..." />
              </FormField>
              <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", borderTop: "1px solid #dee2e6", paddingTop: 14, marginTop: 8 }}>
                <Btn variant="outline" onClick={onVoltar}><ArrowLeft size={13} /> Cancelar</Btn>
                <Btn variant="primary"><CheckCircle size={13} /> Salvar Alteração</Btn>
              </div>
            </form>
          </div>
        </Card>
      </div>
    </>
  );
}

function ConfirmarScreen({ mensagem, onContinuar, onFim }: { mensagem: string; onContinuar: () => void; onFim: () => void }) {
  return (
    <>
      <Breadcrumb items={["Início", "Confirmação"]} />
      <div style={{ maxWidth: 500, margin: "40px auto", padding: "0 16px" }}>
        <Card>
          <SectionTitle title="Operação Realizada" code="09" />
          <div style={{ padding: 28, textAlign: "center" }}>
            <CheckCircle size={48} color="#198754" style={{ marginBottom: 16 }} />
            <p style={{ fontSize: 14, color: "#212529", fontWeight: 600, marginBottom: 8 }}>{mensagem}</p>
            <p style={{ fontSize: 12, color: "#6c757d", marginBottom: 24 }}>Deseja realizar outra consulta?</p>
            <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
              <Btn variant="primary" onClick={onContinuar}><ArrowLeft size={13} /> Voltar ao Menu</Btn>
              <Btn variant="outline" onClick={onFim}><LogOut size={13} /> Encerrar Sessão</Btn>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}

function FimScreen({ onReiniciar }: { onReiniciar: () => void }) {
  return (
    <>
      <Breadcrumb items={["Início", "Sessão Encerrada"]} />
      <div style={{ maxWidth: 440, margin: "40px auto", padding: "0 16px" }}>
        <Card>
          <SectionTitle title="Sessão Encerrada" code="10" />
          <div style={{ padding: 28, textAlign: "center" }}>
            <LogOut size={40} color="#6c757d" style={{ marginBottom: 14 }} />
            <p style={{ fontSize: 13, color: "#6c757d", marginBottom: 20 }}>Sua sessão foi encerrada com segurança.</p>
            <Btn variant="primary" onClick={onReiniciar}>Novo Acesso</Btn>
          </div>
        </Card>
      </div>
    </>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  const [screen, setScreen] = useState<Screen>("escolher");
  const [session, setSession] = useState<Session | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [projetos, setProjetos] = useState<Projeto[]>([]);
  const [projetoDetalheId, setProjetoDetalheId] = useState<number | null>(null);
  const [adminEditId, setAdminEditId] = useState<number | null>(null);
  const [confirmMsg, setConfirmMsg] = useState("");
  const [tipoEscolhido, setTipoEscolhido] = useState<TipoUsuario>("cidadao");
  const [apiError, setApiError] = useState<string | null>(null);

  const carregarProjetos = () => {
    apiFetch("/projetos")
      .then(data => { setProjetos((data ?? []).map(mapProjetoDoBackend)); setApiError(null); })
      .catch(err => setApiError(err.message || "Não foi possível carregar os projetos do servidor."));
  };

  // Carrega os projetos do backend assim que o app inicia.
  useEffect(() => { carregarProjetos(); }, []);

  const handleEscolher = (tipo: TipoUsuario) => {
    setTipoEscolhido(tipo);
    setScreen(tipo === "admin" ? "login_admin" : "login_cidadao");
  };

  const handleLogin = async (user: string, senha: string, nome?: string): Promise<string | null> => {
    if (tipoEscolhido === "cidadao") {
      if (!user || !senha) return "Informe usuário e senha.";
      try {
        const data = await apiFetch("/auth/login", { method: "POST", body: JSON.stringify({ tipo: "cidadao", usuario: user, senha, nome }) });
        setSession({ tipo: "cidadao", nome: data.nome });
        setScreen("menu_cidadao");
        return null;
      } catch (err: any) {
        return err.message || "Não foi possível entrar. Tente novamente.";
      }
    }
    try {
      const data = await apiFetch("/auth/login", { method: "POST", body: JSON.stringify({ tipo: "admin", usuario: user, senha }) });
      setAdminUser({ user, senha: "", nome: data.nome, cargo: data.cargo, secretaria: SECRETARIAS[data.secretariaChave] });
      setSession({ tipo: "admin", nome: data.nome, secretariaChave: data.secretariaChave });
      setScreen("menu_admin");
      return null;
    } catch (err: any) {
      return err.message || "Usuário ou senha inválidos.";
    }
  };

  const handleLogout = () => { setSession(null); setAdminUser(null); setScreen("fim"); };
  const handleReiniciar = () => { setSession(null); setAdminUser(null); setScreen("escolher"); };

  const handleConfirm = (msg: string) => { setConfirmMsg(msg); setScreen("confirmar"); };

  const handleCadastrar = async (dados: Omit<Projeto, "id" | "status" | "percentual" | "historico">) => {
    if (!session?.secretariaChave) return;
    try {
      const data = await apiFetch("/admin/cadastrar", {
        method: "POST",
        body: JSON.stringify({
          secretariaChave: session.secretariaChave,
          nome: dados.nome, descricao: dados.descricao, categoria: dados.categoria,
          bairro: dados.bairro, localizacao: dados.localizacao, orcamento: dados.orcamento,
          dataInicio: dados.dataInicio, previsaoConclusao: dados.previsaoConclusao, beneficiados: dados.beneficiados,
        }),
      });
      const novo = mapProjetoDoBackend(data.projeto);
      setProjetos(prev => [novo, ...prev]);
      handleConfirm(`Projeto "${novo.nome}" cadastrado com sucesso.`);
    } catch (err: any) {
      handleConfirm(err.message || "Não foi possível cadastrar o projeto.");
    }
  };

  const handleStatus = async (id: number, status: string, pct: number, obs: string) => {
    try {
      const data = await apiFetch(`/admin/status/${id}`, {
        method: "PUT",
        body: JSON.stringify({ status, percentual: pct, observacao: obs }),
      });
      const atualizado = mapProjetoDoBackend(data.projeto);
      setProjetos(prev => prev.map(p => (p.id === id ? atualizado : p)));
      handleConfirm(`Status do projeto "${atualizado.nome}" atualizado.`);
    } catch (err: any) {
      handleConfirm(err.message || "Não foi possível atualizar o status do projeto.");
    }
  };

  const menuAtual = session?.tipo === "admin" ? "menu_admin" : "menu_cidadao";

  return (
    <div style={{ minHeight: "100vh", background: "#eef1f5", fontFamily: "'Segoe UI', Arial, sans-serif", fontSize: 13, color: "#212529" }}>
      <Header session={session} onLogout={handleLogout} />

      {apiError && (
        <div style={{ background: "#f8d7da", borderBottom: "1px solid #f5c2c7", color: "#842029", fontSize: 12, textAlign: "center", padding: "6px 12px" }}>
          <AlertCircle size={12} style={{ verticalAlign: "-1px", marginRight: 4 }} />
          {apiError} — verifique se o backend Flask está rodando.
        </div>
      )}

      {screen === "escolher" && <EscolherTipoScreen onEscolher={handleEscolher} />}
      {(screen === "login_cidadao" || screen === "login_admin") && (
        <LoginScreen tipo={tipoEscolhido} onLogin={handleLogin} onVoltar={() => setScreen("escolher")} />
      )}
      {screen === "menu_cidadao" && session && <MenuCidadaoScreen session={session} onNav={setScreen} />}
      {screen === "menu_admin" && session && adminUser && <MenuAdminScreen session={session} adminUser={adminUser} onNav={setScreen} />}
      {screen === "projetos_lista" && (
        <ProjetosListaScreen projetos={projetos} onVerDetalhe={id => { setProjetoDetalheId(id); setScreen("projeto_detalhe"); }} onVoltar={() => setScreen("menu_cidadao")} />
      )}
      {screen === "buscar" && (
        <BuscarScreen projetos={projetos} onVerDetalhe={id => { setProjetoDetalheId(id); setScreen("projeto_detalhe"); }} onVoltar={() => setScreen("menu_cidadao")} />
      )}
      {screen === "secretarias" && <SecretariasScreen projetos={projetos} onVoltar={() => setScreen("menu_cidadao")} />}
      {screen === "obras" && (
        <ObrasScreen projetos={projetos} onVerDetalhe={id => { setProjetoDetalheId(id); setScreen("projeto_detalhe"); }} onVoltar={() => setScreen("menu_cidadao")} />
      )}
      {screen === "projeto_detalhe" && projetoDetalheId != null && (() => {
        const p = projetos.find(x => x.id === projetoDetalheId);
        return p ? <ProjetoDetalheScreen projeto={p} onVoltar={() => setScreen(menuAtual)} /> : null;
      })()}
      {screen === "admin_cadastrar" && adminUser && (
        <AdminCadastrarScreen adminUser={adminUser} onSalvar={handleCadastrar} onVoltar={() => setScreen("menu_admin")} />
      )}
      {screen === "admin_gerenciar" && adminUser && (
        <AdminGerenciarScreen projetos={projetos} adminUser={adminUser} onEditar={id => { setAdminEditId(id); }} onVoltar={() => setScreen("menu_admin")} />
      )}
      {screen === "admin_status" && adminUser && (
        <AdminStatusScreen projetos={projetos} adminUser={adminUser} onSalvar={handleStatus} onVoltar={() => setScreen("menu_admin")} />
      )}
      {screen === "confirmar" && (
        <ConfirmarScreen mensagem={confirmMsg} onContinuar={() => setScreen(menuAtual)} onFim={handleLogout} />
      )}
      {screen === "fim" && <FimScreen onReiniciar={handleReiniciar} />}

      {/* Footer */}
      <footer style={{ textAlign: "center", padding: "20px 16px 28px", fontSize: 11, color: "#adb5bd", borderTop: "1px solid #dee2e6", marginTop: 40 }}>
        Sistema de Transparência Pública · Versão 1.0 · gov.br
      </footer>
    </div>
  );
}
