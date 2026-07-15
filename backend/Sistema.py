import os
from datetime import datetime
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS

# Classes de lógica e dados (POO)

class Usuario:
    def __init__(self, user, senha):
        self.__user = user
        self.__senha = senha

    def get_user(self):
        return self.__user

    def senha_confere(self, senha):
        return self.__senha == senha


class Cidadao(Usuario):
    """Usuário que apenas consulta as informações públicas."""
    def __init__(self, user, senha, nome):
        super().__init__(user, senha)
        self.__nome = nome

    def get_nome(self):
        return self.__nome


class Administrador(Usuario):
    """Usuário responsável por uma secretaria, que cadastra e atualiza projetos."""
    def __init__(self, user, senha, nome, cargo, secretaria):
        super().__init__(user, senha)
        self.__nome = nome
        self.__cargo = cargo
        self.__secretaria = secretaria

    def get_nome(self):
        return self.__nome

    def get_cargo(self):
        return self.__cargo

    def get_secretaria(self):
        return self.__secretaria


class Secretaria:
    def __init__(self, chave, nome, icone, cor):
        self.__chave = chave
        self.__nome = nome
        self.__icone = icone
        self.__cor = cor

    def get_chave(self):
        return self.__chave

    def get_nome(self):
        return self.__nome

    def get_icone(self):
        return self.__icone

    def get_cor(self):
        return self.__cor
    
    def to_dict(self):
        return {
            "chave": self.__chave,
            "nome": self.__nome,
            "icone": self.__icone,
            "cor": self.__cor
        }


class Atualizacao:
    def __init__(self, data, texto, status):
        self.__data = data
        self.__texto = texto
        self.__status = status

    def get_data(self):
        return self.__data

    def get_texto(self):
        return self.__texto

    def get_status(self):
        return self.__status
    
    def to_dict(self):
        return {
            "data": self.__data,
            "texto": self.__texto,
            "status": self.__status
        }


class Projeto:
    _proximo_id = 1

    CORES_STATUS = {
        "Pendente": "#6c757d",
        "Em andamento": "#0078d7",
        "Concluído": "#198754",
        "Atrasado": "#dc3545",
    }

    def __init__(self, nome, descricao, categoria, bairro, localizacao,
                 secretaria, responsavel, orcamento_previsto, data_inicio,
                 previsao_conclusao, beneficiados):
        self.id = Projeto._proximo_id
        Projeto._proximo_id += 1

        self.__nome = nome
        self.__descricao = descricao
        self.__categoria = categoria
        self.__bairro = bairro
        self.__localizacao = localizacao
        self.__secretaria = secretaria
        self.__responsavel = responsavel
        self.__orcamento_previsto = float(orcamento_previsto)
        self.__data_inicio = data_inicio
        self.__previsao_conclusao = previsao_conclusao
        self.__beneficiados = beneficiados

        self.__status = "Pendente"
        self.__percentual = 0
        self.__historico = []
        self.adicionar_atualizacao("Projeto cadastrado no sistema.", "Pendente")

    # ---- getters ----
    def get_nome(self): return self.__nome
    def get_descricao(self): return self.__descricao
    def get_categoria(self): return self.__categoria
    def get_bairro(self): return self.__bairro
    def get_localizacao(self): return self.__localizacao
    def get_secretaria(self): return self.__secretaria
    def get_responsavel(self): return self.__responsavel
    def get_orcamento_previsto(self): return self.__orcamento_previsto
    def get_data_inicio(self): return self.__data_inicio
    def get_previsao_conclusao(self): return self.__previsao_conclusao
    def get_beneficiados(self): return self.__beneficiados
    def get_status(self): return self.__status
    def get_percentual(self): return self.__percentual
    def get_historico(self): return self.__historico

    def get_cor_status(self):
        return self.CORES_STATUS.get(self.__status, "#6c757d")

    def get_orcamento_formatado(self):
        return f"R$ {self.__orcamento_previsto:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")

    # ---- ações ----
    def adicionar_atualizacao(self, texto, status):
        self.__historico.append(Atualizacao(data_hoje(), texto, status))

    def atualizar_dados(self, nome, descricao, categoria, bairro, localizacao,
                         orcamento_previsto, data_inicio, previsao_conclusao, beneficiados):
        self.__nome = nome
        self.__descricao = descricao
        self.__categoria = categoria
        self.__bairro = bairro
        self.__localizacao = localizacao
        self.__orcamento_previsto = float(orcamento_previsto)
        self.__data_inicio = data_inicio
        self.__previsao_conclusao = previsao_conclusao
        self.__beneficiados = beneficiados
        self.adicionar_atualizacao("Dados do projeto foram atualizados.", self.__status)

    def alterar_status(self, novo_status, novo_percentual, observacao):
        self.__status = novo_status
        self.__percentual = novo_percentual
        texto = observacao if observacao else f"Status alterado para {novo_status}."
        self.adicionar_atualizacao(texto, novo_status)
    
    def to_dict(self):
        return {
            "id": self.id,
            "nome": self.__nome,
            "descricao": self.__descricao,
            "categoria": self.__categoria,
            "bairro": self.__bairro,
            "localizacao": self.__localizacao,
            "secretaria": self.__secretaria.to_dict(),
            "responsavel": {
                "nome": self.__responsavel.get_nome(),
                "cargo": self.__responsavel.get_cargo()
            },
            "orcamento": self.__orcamento_previsto,
            "orcamentoFormatado": self.get_orcamento_formatado(),
            "dataInicio": self.__data_inicio,
            "previsaoConclusao": self.__previsao_conclusao,
            "beneficiados": self.__beneficiados,
            "status": self.__status,
            "percentual": self.__percentual,
            "corStatus": self.get_cor_status(),
            "historico": [h.to_dict() for h in self.__historico]
        }


def data_hoje():
    return datetime.now().strftime("%d/%m/%Y")


# Configuração do Flask e dados em memória

app = Flask(__name__, static_folder='../dist', static_url_path='/')
CORS(app)

app.secret_key = os.environ.get("SECRET_KEY", "chave-secreta-consulta-publica")

SECRETARIAS = {
    "educacao": Secretaria("educacao", "Secretaria de Educação e Cultura", "🎓", "#1a6fc4"),
    "saude": Secretaria("saude", "Secretaria de Saúde", "➕", "#1a9e5f"),
    "infraestrutura": Secretaria("infraestrutura", "Secretaria de Infraestrutura", "🚧", "#c48a1a"),
    "meio_ambiente": Secretaria("meio_ambiente", "Secretaria de Meio Ambiente", "🌿", "#1a9e9e"),
    "cultura": Secretaria("cultura", "Secretaria de Cultura", "🎭", "#7a3ec4"),
    "esporte": Secretaria("esporte", "Secretaria de Esporte", "🏃", "#c43a1a"),
}

ADMINISTRADORES = {
    "educacao": Administrador("adm_educacao", "123", "Fernanda Oliveira", "Coordenadora de Obras", SECRETARIAS["educacao"]),
    "saude": Administrador("adm_saude", "123", "Dra. Mariana Costa", "Secretária de Saúde", SECRETARIAS["saude"]),
    "infraestrutura": Administrador("adm_infra", "123", "Carlos Lima", "Secretário de Obras", SECRETARIAS["infraestrutura"]),
    "meio_ambiente": Administrador("adm_ambiente", "123", "Renato Farias", "Coordenador de Meio Ambiente", SECRETARIAS["meio_ambiente"]),
    "cultura": Administrador("adm_cultura", "123", "Juliana Prado", "Coordenadora de Cultura e Eventos", SECRETARIAS["cultura"]),
    "esporte": Administrador("adm_esporte", "123", "Bruno Cardoso", "Coordenador de Esportes", SECRETARIAS["esporte"]),
}

LISTA_PROJETOS = []


def seed_projetos():
    """Cadastra um projeto de exemplo para o sistema não iniciar vazio."""
    p = Projeto(
        nome="Reforma da Escola Municipal Centro",
        descricao="Reforma geral das salas de aula, quadra e telhado da escola.",
        categoria="Reforma",
        bairro="Centro",
        localizacao="Rua das Flores, 123",
        secretaria=SECRETARIAS["educacao"],
        responsavel=ADMINISTRADORES["educacao"],
        orcamento_previsto=2400000.00,
        data_inicio="10/03/2026",
        previsao_conclusao="15/11/2026",
        beneficiados="Cerca de 800 alunos",
    )
    p.alterar_status("Em andamento", 78, "Obras na quadra e no telhado em andamento.")
    LISTA_PROJETOS.append(p)


seed_projetos()


def buscar_projeto(projeto_id):
    for p in LISTA_PROJETOS:
        if p.id == projeto_id:
            return p
    return None


# ========================================================
# API ENDPOINTS
# ========================================================

@app.route('/')
def serve_index():
    """Serve o index.html do SPA React."""
    return send_from_directory(app.static_folder, 'index.html')


@app.route('/api/secretarias', methods=['GET'])
def api_secretarias():
    """Retorna lista de secretarias com contagem de projetos."""
    contagem = {chave: 0 for chave in SECRETARIAS}
    for p in LISTA_PROJETOS:
        contagem[p.get_secretaria().get_chave()] += 1
    
    secretarias_dict = {}
    for chave, sec in SECRETARIAS.items():
        secretarias_dict[chave] = {
            **sec.to_dict(),
            "contagem": contagem[chave]
        }
    
    return jsonify(secretarias_dict)


@app.route('/api/projetos', methods=['GET'])
def api_projetos():
    """Retorna lista de projetos, opcionalmente filtrada por secretaria."""
    secretaria_chave = request.args.get('secretaria')
    projetos = LISTA_PROJETOS
    
    if secretaria_chave:
        projetos = [p for p in LISTA_PROJETOS if p.get_secretaria().get_chave() == secretaria_chave]
    
    return jsonify([p.to_dict() for p in projetos])


@app.route('/api/projetos/buscar', methods=['POST'])
def api_buscar_projetos():
    """Busca projetos por termo."""
    termo = request.json.get('termo', '').lower()
    resultados = []
    
    for p in LISTA_PROJETOS:
        if (termo in p.get_nome().lower()
                or termo in p.get_bairro().lower()
                or termo in p.get_secretaria().get_nome().lower()):
            resultados.append(p)
    
    return jsonify([p.to_dict() for p in resultados])


@app.route('/api/projetos/<int:projeto_id>', methods=['GET'])
def api_projeto_detalhe(projeto_id):
    """Retorna detalhes de um projeto específico."""
    projeto = buscar_projeto(projeto_id)
    if projeto is None:
        return jsonify({"erro": "Projeto não encontrado"}), 404
    
    return jsonify(projeto.to_dict())


@app.route('/api/projetos/obras', methods=['GET'])
def api_obras():
    """Retorna projetos em andamento."""
    projetos = [p for p in LISTA_PROJETOS if p.get_status() == "Em andamento"]
    return jsonify([p.to_dict() for p in projetos])


@app.route('/api/auth/login', methods=['POST'])
def api_login():
    """Autentica um usuário (cidadão ou admin)."""
    data = request.json
    tipo = data.get('tipo')
    usuario = data.get('usuario', '').strip()
    senha = data.get('senha', '').strip()
    nome = data.get('nome', '').strip()
    
    if tipo == 'cidadao':
        if usuario and senha:
            return jsonify({
                "sucesso": True,
                "tipo": "cidadao",
                "nome": nome if nome else usuario,
                "usuario": usuario
            })
        return jsonify({"sucesso": False, "erro": "Informe usuário e senha para continuar."}), 400
    
    elif tipo == 'admin':
        for chave, admin in ADMINISTRADORES.items():
            if admin.get_user() == usuario and admin.senha_confere(senha):
                return jsonify({
                    "sucesso": True,
                    "tipo": "admin",
                    "nome": admin.get_nome(),
                    "cargo": admin.get_cargo(),
                    "secretaria": admin.get_secretaria().to_dict(),
                    "secretariaChave": chave
                })
        return jsonify({"sucesso": False, "erro": "Usuário ou senha inválidos."}), 401
    
    return jsonify({"sucesso": False, "erro": "Tipo de usuário inválido."}), 400


@app.route('/api/admin/cadastrar', methods=['POST'])
def api_admin_cadastrar():
    """Cadastra um novo projeto (apenas admin)."""
    data = request.json
    secretaria_chave = data.get('secretariaChave')
    
    if secretaria_chave not in ADMINISTRADORES:
        return jsonify({"erro": "Secretaria inválida"}), 403
    
    try:
        novo = Projeto(
            nome=data.get('nome'),
            descricao=data.get('descricao'),
            categoria=data.get('categoria'),
            bairro=data.get('bairro'),
            localizacao=data.get('localizacao'),
            secretaria=SECRETARIAS[secretaria_chave],
            responsavel=ADMINISTRADORES[secretaria_chave],
            orcamento_previsto=data.get('orcamento', '0'),
            data_inicio=data.get('dataInicio'),
            previsao_conclusao=data.get('previsaoConclusao'),
            beneficiados=data.get('beneficiados'),
        )
        LISTA_PROJETOS.append(novo)
        return jsonify({"sucesso": True, "projeto": novo.to_dict()}), 201
    except Exception as e:
        return jsonify({"erro": str(e)}), 400


@app.route('/api/admin/atualizar/<int:projeto_id>', methods=['PUT'])
def api_admin_atualizar(projeto_id):
    """Atualiza dados de um projeto (apenas admin)."""
    projeto = buscar_projeto(projeto_id)
    if projeto is None:
        return jsonify({"erro": "Projeto não encontrado"}), 404
    
    data = request.json
    try:
        projeto.atualizar_dados(
            nome=data.get('nome'),
            descricao=data.get('descricao'),
            categoria=data.get('categoria'),
            bairro=data.get('bairro'),
            localizacao=data.get('localizacao'),
            orcamento_previsto=data.get('orcamento', '0'),
            data_inicio=data.get('dataInicio'),
            previsao_conclusao=data.get('previsaoConclusao'),
            beneficiados=data.get('beneficiados'),
        )
        return jsonify({"sucesso": True, "projeto": projeto.to_dict()})
    except Exception as e:
        return jsonify({"erro": str(e)}), 400


@app.route('/api/admin/status/<int:projeto_id>', methods=['PUT'])
def api_admin_status(projeto_id):
    """Altera o status de um projeto (apenas admin)."""
    projeto = buscar_projeto(projeto_id)
    if projeto is None:
        return jsonify({"erro": "Projeto não encontrado"}), 404
    
    data = request.json
    try:
        projeto.alterar_status(
            novo_status=data.get('status'),
            novo_percentual=data.get('percentual', 0),
            observacao=data.get('observacao', '')
        )
        return jsonify({"sucesso": True, "projeto": projeto.to_dict()})
    except Exception as e:
        return jsonify({"erro": str(e)}), 400


@app.route('/api/admin/projetos', methods=['GET'])
def api_admin_projetos():
    """Retorna projetos da secretaria do admin logado."""
    secretaria_chave = request.args.get('secretariaChave')
    
    if secretaria_chave not in ADMINISTRADORES:
        return jsonify({"erro": "Secretaria inválida"}), 403
    
    projetos = [p for p in LISTA_PROJETOS if p.get_secretaria().get_chave() == secretaria_chave]
    return jsonify([p.to_dict() for p in projetos])


if __name__ == '__main__':
    app.run(debug=True)
