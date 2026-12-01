💰 EducaFin

Aplicativo Android de educação financeira gratuito, offline e sem coleta de dados, para o público em geral.

📖 Sobre o projeto

O EducaFin nasceu da preocupação com o aumento do endividamento das famílias brasileiras e com a popularização das apostas esportivas online. A proposta é democratizar o acesso ao conhecimento financeiro, com conteúdo claro, visual e que funcione no bolso de qualquer pessoa.

Projeto desenvolvido por George Tunes Filho como Atividade Extensionista do curso de Bacharelado em Engenharia de Software do Centro Universitário Internacional UNINTER, em Lajeado/RS.

Alinhamento com os ODS
ODS	Relação com o projeto
ODS 4 – Educação de Qualidade (principal)	Acesso a educação financeira gratuita
ODS 1 – Erradicação da Pobreza	Prevenção do superendividamento
ODS 10 – Redução das Desigualdades	Inclusão digital e financeira
✨ Funcionalidades
📚 Curso completo com 5 módulos e 30 aulas, com capas ilustradas
🧠 Quiz para fixar o conteúdo
📊 Relatórios de acompanhamento
🎨 Temas de cor personalizáveis
📱 Design responsivo, pensado para celulares
🔒 Privacidade total: dados armazenados apenas no aparelho, sem coleta (LGPD)
📴 Funciona offline
🛠️ Tecnologias
HTML, CSS e JavaScript (interface)
Capacitor (empacotamento híbrido para Android)
Android Studio / emulador e aparelho físico para testes
Git e GitHub para controle de configuração
📂 Estrutura do repositório
EducaFin/
├── www/                  # Código-fonte do app (HTML, CSS, JS)
│   └── content/
│       └── modulos.json  # Conteúdo do curso (módulos e aulas)
├── android/              # Projeto Android gerado pelo Capacitor
├── capacitor.config.*    # Configuração do Capacitor
└── package.json

⚠️ Ajuste a árvore acima conforme a estrutura real do repositório.

🚀 Como executar
Instalar o APK
Acesse a aba Releases deste repositório.
Baixe o arquivo .apk da versão mais recente.
No Android, permita a instalação de apps de fontes desconhecidas e abra o arquivo.
Rodar a partir do código

Pré-requisitos: Node.js e Android Studio.

bash
# 1. Clonar o repositório
git clone https://github.com/georgetnf/EducaFin.git
cd EducaFin

# 2. Instalar dependências
npm install

# 3. Sincronizar os arquivos web com o projeto Android
npx cap sync android

# 4. Abrir no Android Studio e executar no emulador ou aparelho
npx cap open android
🎬 Demonstração

Vídeos mostrando as funcionalidades do app (Introdução, Quiz, Funcionalidades e Relatórios):

Assistir no Google Drive
<!-- Adicione prints do app aqui: ![Tela inicial](docs/screenshots/home.png) -->
🧪 Qualidade e testes
Testado em aparelho Android físico e emulador
Métricas de tamanho do código (SLOC/KSLOC)
Controle de configuração via Git/GitHub
🗺️ Roadmap
[x] Levantamento e proposta (Atividade Extensionista I)
[x] Projeto: viabilidade, requisitos e modelos (Atividade Extensionista II)
[x] MVP funcional com curso, quiz e relatórios (Atividade Extensionista III)
[ ] Novos módulos e conteúdos
[ ] Publicação na Google Play
⚖️ Aviso

O conteúdo do EducaFin é educativo e não constitui recomendação de investimento ou consultoria financeira.

👤 Autor

George Tunes Filho Engenharia de Software, UNINTER, Lajeado/RS GitHub: @georgetnf

📄 Licença

Defina a licença do projeto (por exemplo, MIT) e adicione o arquivo LICENSE.
