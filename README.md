# Avaliação de Desempenho Cromex (protótipo)

Protótipo navegável com dados fictícios. Não use dados reais de colaboradores.

- `index.html`: telas do colaborador, do gestor e do painel do DH
- `salvar.js`: guarda o preenchimento no Supabase, ou só no navegador quando `config.js` está vazio
- `config.js`: endereço e chave pública do projeto no Supabase
- `supabase/01-estrutura.sql`: tabelas e regras de acesso

## Ligar ao Supabase

1. Crie o projeto (região São Paulo) e rode `supabase/01-estrutura.sql` no SQL Editor.
2. Inclua em `participantes` o e-mail de quem pode entrar. Crie a pessoa e a senha em Authentication, Users, Add user, porque o envio de e-mail padrão do Supabase só atende a equipe do projeto.
3. Em Authentication, URL Configuration, informe o endereço do site.
4. Preencha `config.js` com a URL do projeto e a chave publishable. Nunca use a chave secret.

## Limites do protótipo

- O preenchimento é um só, compartilhado por todos. Se duas pessoas editarem ao mesmo tempo, vale a última gravação.
- Dos anexos fica guardado apenas o nome, não o arquivo.
- O endereço do site abre para quem tiver o link. O preenchimento salvo exige login.
