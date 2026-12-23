// Liga o protótipo ao Supabase. O index.html entrega o estado das telas por
// window.claude.hot; aqui esse estado é guardado e devolvido na abertura.
(() => {
  const { url, chave } = window.SUPABASE_CONFIG || {};
  const LOCAL = 'avaliacao-desempenho';
  const SALA = 'compartilhado';
  const banco = url && chave && window.supabase ? window.supabase.createClient(url, chave) : null;

  let ler = null;
  let ultimo = '';
  let conectado = false;
  let salvando = false;

  const barra = document.createElement('div');
  barra.setAttribute('role', 'status');
  barra.style.cssText =
    'display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:center;padding:10px 16px;background:#EAF3FE;color:#16263D;font:14px Roboto,Arial,sans-serif';

  const mostrar = (texto, ...itens) => {
    barra.textContent = texto;
    barra.append(...itens);
  };

  const rodape = (texto) => {
    const no = document.querySelector('footer .w');
    if (no) no.textContent = texto;
  };

  const botao = (texto, acao) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = texto;
    b.style.cssText =
      'min-height:40px;padding:0 14px;border:0;border-radius:8px;background:#1570E0;color:#fff;font:500 14px Roboto,Arial,sans-serif;cursor:pointer';
    b.onclick = acao;
    return b;
  };

  const lerLocal = () => {
    try {
      return JSON.parse(localStorage.getItem(LOCAL));
    } catch {
      return null;
    }
  };

  const campo = (tipo, texto, preenchimento) => {
    const c = document.createElement('input');
    c.type = tipo;
    c.placeholder = texto;
    c.autocomplete = preenchimento;
    c.setAttribute('aria-label', texto);
    c.style.cssText =
      'width:min(100%,220px);min-height:40px;padding:0 12px;border:1px solid #CBD6E3;border-radius:8px;font:16px Roboto,Arial,sans-serif';
    return c;
  };

  // O envio de e-mail padrão do Supabase só atende a equipe do projeto.
  // As demais pessoas entram com a senha criada em Authentication > Users.
  const pedirLogin = () => {
    const email = campo('email', 'Seu e-mail', 'username');
    const senha = campo('password', 'Sua senha', 'current-password');
    const itens = [email, senha];
    const emailValido = () => email.value.trim() && email.reportValidity();
    const entrar = botao('Entrar', async () => {
      if (!emailValido() || !senha.value) {
        mostrar('Preencha o e-mail e a senha.', ...itens);
        return;
      }
      entrar.disabled = true;
      const { error } = await banco.auth.signInWithPassword({ email: email.value.trim(), password: senha.value });
      if (!error) {
        location.reload();
        return;
      }
      entrar.disabled = false;
      mostrar('Não foi possível entrar. Confira o e-mail e a senha.', ...itens);
    });
    const link = botao('Receber link por e-mail', async () => {
      if (!emailValido()) {
        mostrar('Preencha o seu e-mail.', ...itens);
        return;
      }
      link.disabled = true;
      const { error } = await banco.auth.signInWithOtp({
        email: email.value.trim(),
        options: { emailRedirectTo: location.origin + location.pathname },
      });
      if (error) {
        link.disabled = false;
        mostrar('O link não foi enviado. Entre com a senha ou tente de novo mais tarde.', ...itens);
      } else {
        mostrar('Enviamos um link para o seu e-mail. Abra neste mesmo navegador.');
      }
    });
    senha.onkeydown = (ev) => {
      if (ev.key === 'Enter') entrar.click();
    };
    link.style.background = 'transparent';
    link.style.color = '#0F5CBD';
    itens.push(entrar, link);
    mostrar('Entre para salvar e ver o preenchimento compartilhado.', ...itens);
  };

  const carregar = async () => {
    if (!banco) {
      mostrar('Protótipo com dados fictícios. O preenchimento fica guardado só neste navegador.');
      return lerLocal();
    }
    const { data } = await banco.auth.getSession();
    if (!data.session) {
      pedirLogin();
      return lerLocal();
    }
    const sair = botao('Sair', async () => {
      await banco.auth.signOut();
      location.reload();
    });
    const { data: permitido, error: erroAcesso } = await banco.rpc('participa');
    if (erroAcesso || !permitido) {
      mostrar(erroAcesso ? 'Não foi possível conectar. Recarregue a página.' : 'Este e-mail ainda não tem acesso ao preenchimento compartilhado.', sair);
      return lerLocal();
    }
    const { data: linha, error } = await banco.from('estado_prototipo').select('dados').eq('id', SALA).maybeSingle();
    if (error) {
      mostrar('Não foi possível carregar o preenchimento. Recarregue a página.', sair);
      return lerLocal();
    }
    conectado = true;
    mostrar('Preenchimento compartilhado. Use só dados fictícios.', sair);
    return linha?.dados;
  };

  const salvar = async () => {
    if (!ler || salvando) return;
    const agora = JSON.stringify(ler());
    if (agora === ultimo) return;
    if (!conectado) {
      try {
        localStorage.setItem(LOCAL, agora);
      } catch {
        mostrar('Este navegador não permite guardar o preenchimento.');
      }
      ultimo = agora;
      return;
    }
    salvando = true;
    const { error } = await banco
      .from('estado_prototipo')
      .upsert({ id: SALA, dados: JSON.parse(agora) });
    salvando = false;
    if (error) {
      rodape('A última alteração ainda não foi salva. Tentando de novo.');
    } else {
      ultimo = agora;
      rodape('Protótipo com dados fictícios. Última alteração salva às ' + new Date().toLocaleTimeString('pt-BR') + '.');
    }
  };

  window.claude = {
    hot: {
      snapshot: (fn) => {
        ler = fn;
      },
      ready: async (iniciar) => {
        document.body.prepend(barra);
        const dados = await carregar().catch(() => {
          mostrar('Não foi possível conectar. Recarregue a página.');
          return lerLocal();
        });
        iniciar(dados);
        ultimo = JSON.stringify(ler());
        rodape(
          conectado
            ? 'Protótipo com dados fictícios. O preenchimento é compartilhado com quem tem acesso.'
            : 'Protótipo com dados fictícios. O preenchimento fica guardado só neste navegador.',
        );
        setInterval(salvar, 1500);
        addEventListener('pagehide', salvar);
      },
    },
    use: async () => ({
      save: async ({ filename, data }) => {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(data);
        link.download = filename;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 10000);
      },
    }),
  };
})();
