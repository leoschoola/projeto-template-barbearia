# 💈 Fah Cortes — Template de Barbearia

Site completo para barbearias de pequeno porte, com agendamento online, vitrine de barbeiros, planos de assinatura, produtos e unidades com mapa. Inclui área administrativa para gerenciar todo o conteúdo.

🔗 **Demo:** https://projeto-template-barbearia.vercel.app

---

## ✨ Funcionalidades

- **Agendamento online** — escolha de barbeiro, serviço, data e horário, com bloqueio de horários já ocupados e aba "Meus Agendamentos"
- **Barbeiros** — cards com especialidade e sistema de curtidas
- **Planos de assinatura**, **produtos** e **unidades** (com mapa do Google Maps)
- **Autenticação JWT** — login, cadastro e perfis (`ADMIN`, `USER`, `BARBEIRO`), com logout automático em token expirado
- **Painel de admin** — adicionar, editar e remover barbeiros, planos, produtos e unidades via modais, com upload e pré-visualização de imagem
- **Notificações (toasts)** de sucesso, remoção e erro
- **Layout responsivo** para celular, tablet e desktop
- **Modo demo** — sem backend disponível, o site continua navegável com dados locais

## 🛠️ Tecnologias

| Front-end | Back-end (em desenvolvimento) |
|---|---|
| React 19 + TypeScript | Java + Spring Boot |
| React Router v7 | Spring Security + JWT |
| Context API (auth e toasts) | MySQL 8 |
| CSS modular por componente | Docker Compose |
| React Icons / Font Awesome | |

## 🗂️ Estrutura

```
src/
├── api/          # Camada de acesso à API REST (fetch com token JWT)
├── components/   # Componentes reutilizáveis (Header, Cards, Modal, Form...)
├── context/      # AuthContext e ToastContext
├── pages/        # Home, Barbeiros, Agendar, Planos, Produtos, Unidades, Login, Cadastro
└── utils/
```

## 🚀 Rodando localmente

```bash
git clone https://github.com/leoschoola/projeto-template-barbearia.git
cd projeto-template-barbearia
npm install
npm start
```

Acesse http://localhost:3000.

Para usar com a API, suba o backend (porta `8080`) com `docker compose up --build` e ajuste `REACT_APP_API_URL` no arquivo `.env`.

## 👤 Autor

**Leonardo Schoola** — Desenvolvedor Front-end estudando Back-end

[LinkedIn](https://www.linkedin.com/in/leonardoschoola) · leonardoschooladev@gmail.com
