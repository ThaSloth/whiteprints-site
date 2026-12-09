/* Todos os textos editáveis no admin.
   O site já traz estes valores no HTML; o admin só guarda o que for alterado.
   tipo: 'linha' (uma linha), 'texto' (várias linhas), 'lista' (separado por vírgulas).
   Em 'texto' com itálico: escreva *assim* para ficar em itálico. */
window.WP_TEXTOS = [
  { grupo: 'Menu', key: 'menu_1', label: 'Menu — 01', tipo: 'linha', def: 'serviços' },
  { grupo: 'Menu', key: 'menu_2', label: 'Menu — 02', tipo: 'linha', def: 'trabalhos' },
  { grupo: 'Menu', key: 'menu_3', label: 'Menu — 03', tipo: 'linha', def: 'pedir orçamento' },

  { grupo: 'Abertura', key: 'hero_etiqueta', label: 'Etiqueta por cima do título', tipo: 'linha', def: 'estúdio criativo — silves, algarve' },
  { grupo: 'Abertura', key: 'hero_titulo', label: 'Título (antes da palavra animada)', tipo: 'linha', def: 'nós imprimimos' },
  { grupo: 'Abertura', key: 'hero_palavras', label: 'Palavras que se escrevem e apagam (separadas por vírgulas)', tipo: 'lista', def: 'cartões, lonas, t-shirts, montras, menus, a tua marca' },

  { grupo: 'Estúdio', key: 'estudio_etiqueta', label: 'Etiqueta', tipo: 'linha', def: 'Silves · Algarve' },
  { grupo: 'Estúdio', key: 'estudio_texto', label: 'Texto (use *asteriscos* para itálico)', tipo: 'texto', def: 'A whiteprints é o vosso estúdio de *design e artes gráficas* no Algarve — da primeira ideia ao trabalho entregue.' },

  { grupo: 'O que fazemos', key: 'servicos_titulo', label: 'Título da secção', tipo: 'linha', def: 'O que fazemos' },
  { grupo: 'O que fazemos', key: 'area1_nome', label: 'Área 1 — nome', tipo: 'linha', def: 'Impressão' },
  { grupo: 'O que fazemos', key: 'area1_texto', label: 'Área 1 — o que inclui', tipo: 'texto', def: 'Cartões de visita, menus e preçários, folhetos, cartazes, convites, envelopes e impressão fotográfica.' },
  { grupo: 'O que fazemos', key: 'area2_nome', label: 'Área 2 — nome', tipo: 'linha', def: 'Grande formato' },
  { grupo: 'O que fazemos', key: 'area2_texto', label: 'Área 2 — o que inclui', tipo: 'texto', def: 'Lonas, telas, painéis e sinalética.' },
  { grupo: 'O que fazemos', key: 'area3_nome', label: 'Área 3 — nome', tipo: 'linha', def: 'Personalização' },
  { grupo: 'O que fazemos', key: 'area3_texto', label: 'Área 3 — o que inclui', tipo: 'texto', def: 'Têxtil DTF, autocolantes, vinil de recorte e impressão 3D.' },
  { grupo: 'O que fazemos', key: 'area4_nome', label: 'Área 4 — nome', tipo: 'linha', def: 'Editorial' },
  { grupo: 'O que fazemos', key: 'area4_texto', label: 'Área 4 — o que inclui', tipo: 'texto', def: 'Revistas e catálogos, cadernos e blocos.' },
  { grupo: 'O que fazemos', key: 'area5_nome', label: 'Área 5 — nome', tipo: 'linha', def: 'Digital' },
  { grupo: 'O que fazemos', key: 'area5_texto', label: 'Área 5 — o que inclui', tipo: 'texto', def: 'Gestão de redes sociais, fotografia e vídeo.' },

  { grupo: 'Trabalhos', key: 'trabalhos_titulo', label: 'Título da secção', tipo: 'linha', def: 'Trabalhos' },

  { grupo: 'Pedido de orçamento', key: 'pedido_titulo', label: 'Título da secção', tipo: 'linha', def: 'Pedido de orçamento' },
  { grupo: 'Pedido de orçamento', key: 'pedido_frase1', label: 'Frase grande — 1.ª linha', tipo: 'linha', def: 'Tens uma ideia?' },
  { grupo: 'Pedido de orçamento', key: 'pedido_frase2', label: 'Frase grande — 2.ª linha (itálico)', tipo: 'linha', def: 'Conta-nos.' },
  { grupo: 'Pedido de orçamento', key: 'pedido_botao', label: 'Texto do botão', tipo: 'linha', def: 'Receber formulário' },
  { grupo: 'Pedido de orçamento', key: 'pedido_sucesso', label: 'Mensagem depois de enviar', tipo: 'texto', def: 'Vê o teu email: enviámos-te o link para nos contares o que precisas. Demora cerca de 2 minutos.' },

  { grupo: 'Contactos e rodapé', key: 'contacto_email', label: 'Email', tipo: 'linha', def: 'info@whiteprints.pt' },
  { grupo: 'Contactos e rodapé', key: 'contacto_telefone', label: 'Telefone', tipo: 'linha', def: '+351 915 645 596' },
  { grupo: 'Contactos e rodapé', key: 'contacto_horario', label: 'Horário', tipo: 'linha', def: 'Seg–Sex 09:00–18:30 · Sáb 09:00–13:00' },
  { grupo: 'Contactos e rodapé', key: 'link_instagram', label: 'Link do Instagram', tipo: 'linha', def: 'https://instagram.com/_whiteprints/' },
  { grupo: 'Contactos e rodapé', key: 'link_whatsapp', label: 'Link do WhatsApp', tipo: 'linha', def: 'https://wa.me/message/7SPKF7ZRDGOWN1' },
  { grupo: 'Janela do WhatsApp', key: 'whatsapp_numero', label: 'Número do WhatsApp (com indicativo)', tipo: 'linha', def: '+351 915 645 596' },
  { grupo: 'Janela do WhatsApp', key: 'whatsapp_saudacao', label: 'Mensagem de boas-vindas', tipo: 'texto', def: 'Olá! 👋 Conta-nos o que precisas e respondemos por WhatsApp assim que possível.' },
  { grupo: 'Janela do WhatsApp', key: 'whatsapp_estado', label: 'Linha por baixo do nome', tipo: 'linha', def: 'Respondemos Seg–Sex 9h–18h30' }
];

/* Campos de SEO (separador «SEO» do admin). */
window.WP_SEO = [
  { key: 'seo_titulo', label: 'Título nos resultados do Google (≈ 60 caracteres)', tipo: 'linha', max: 70, def: 'whiteprints — Artes Gráficas e Design · Armação de Pêra, Algarve' },
  { key: 'seo_descricao', label: 'Descrição nos resultados do Google (≈ 155 caracteres)', tipo: 'texto', max: 170, def: 'Design gráfico, impressão, fotografia e redes sociais em Armação de Pêra e Silves, Algarve. Cartões de visita, flyers, menus, lonas e têxtil DTF. Peça orçamento.' },
  { key: 'seo_imagem', label: 'Imagem de partilha (aparece no WhatsApp, Facebook…)', tipo: 'imagem', def: 'assets/og.jpg' },
  { key: 'negocio_morada', label: 'Morada (rua e número) — ajuda nas pesquisas locais', tipo: 'linha', def: '' },
  { key: 'negocio_codpostal', label: 'Código postal', tipo: 'linha', def: '' },
  { key: 'negocio_localidade', label: 'Localidade', tipo: 'linha', def: 'Silves' },
  { key: 'negocio_zonas', label: 'Zonas que servem (separadas por vírgulas)', tipo: 'lista', def: 'Silves, Armação de Pêra, Lagoa, Carvoeiro, Ferragudo, Albufeira, Portimão' }
];
