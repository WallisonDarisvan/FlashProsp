export interface LeadPayload {
  id: number;
  slug: string;
  nome: string;
  niche: string;
  telefone: string;
  endereco: string | null;
  cidade: string | null;
  rating: string | number | null;
  total_avaliacoes: number | null;
  dados_extras: {
    horarios?: string[];
    bairro?: string | null;
    coordenadas?: { lat: number; lng: number } | null;
  } | null;
  status: string;
  site_payload?: {
    template_id?: string;
    accent_color?: string;
    headline?: string;
    subheadline?: string;
    sobre_nos?: string;
    servicos?: Array<{ title: string; description: string; highlight?: string }>;
    faq?: Array<{ pergunta: string; resposta: string }>;
  } | null;
}

export interface NicheServiceItem {
  title: string;
  description: string;
  highlight: string;
}

export interface NicheThemeConfig {
  key: string;
  label: string;
  tagline: string;
  subheadline: string;
  ctaLabel: string;
  whatsappMessage: (nome: string) => string;
  coverImage: string;
  secondaryImage: string;
  palette: {
    bg: string;
    surface: string;
    surfaceAlt: string;
    text: string;
    textMuted: string;
    primary: string;
    primaryText: string;
    accent: string;
    border: string;
    heroOverlay: string;
    isDark: boolean;
  };
  servicesTitle: string;
  servicesSubtitle: string;
  services: NicheServiceItem[];
  differentials: Array<{ title: string; detail: string }>;
}

const NICHE_CONFIGS: Record<string, NicheThemeConfig> = {
  barbearia: {
    key: 'barbearia',
    label: 'Barbearia & Estilo Masculino',
    tagline: 'Corte de precisão, barba alinhada e atendimento sem espera',
    subheadline:
      'Visual moderno, acabamento na navalha e horário reservado direto no WhatsApp com quem entende do seu estilo.',
    ctaLabel: 'Agendar Horário no WhatsApp',
    whatsappMessage: (nome) =>
      `Olá! Vi o site da ${nome} e gostaria de agendar um horário.`,
    coverImage:
      'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=1400&q=80',
    secondaryImage:
      'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=900&q=80',
    palette: {
      bg: '#0c0d10',
      surface: '#15171c',
      surfaceAlt: '#1d2027',
      text: '#f5f5f4',
      textMuted: '#a1a1aa',
      primary: '#d4a359',
      primaryText: '#111111',
      accent: '#22c55e',
      border: 'rgba(255,255,255,0.1)',
      heroOverlay:
        'linear-gradient(105deg, rgba(12,13,16,0.95) 0%, rgba(12,13,16,0.82) 55%, rgba(12,13,16,0.55) 100%)',
      isDark: true,
    },
    servicesTitle: 'Serviços em Destaque',
    servicesSubtitle: 'Técnica clássica e moderna com produtos profissionais para o seu visual.',
    services: [
      {
        title: 'Corte Masculino & Degradê',
        description:
          'Visagismo personalizado com acabamento na máquina, tesoura e navalha para durar a semana toda.',
        highlight: 'Mais pedido',
      },
      {
        title: 'Barboterapia Completa',
        description:
          'Toalha quente, esfoliação, alinhamento preciso e hidratação com óleo essencial para barba.',
        highlight: 'Relaxamento',
      },
      {
        title: 'Combo Corte + Barba',
        description:
          'Pacote completo com finalização profissional, sobrancelha alinhada e atendimento pontual.',
        highlight: 'Melhor custo',
      },
      {
        title: 'Pigmentação & Acabamento',
        description:
          'Correção discreta de falhas e contorno definido para eventos ou rotina executiva.',
        highlight: 'Detalhe',
      },
    ],
    differentials: [
      { title: 'Horário Respeitado', detail: 'Agendamento ágil pelo WhatsApp sem fila de espera.' },
      { title: 'Materiais Esterilizados', detail: 'Lâminas descartáveis e higienização rigorosa.' },
      { title: 'Avaliação Real no Google', detail: 'Reconhecimento comprovado pelos clientes da região.' },
    ],
  },
  estetica: {
    key: 'estetica',
    label: 'Estética & Beleza',
    tagline: 'Cuidado personalizado para realçar sua beleza natural',
    subheadline:
      'Protocolos seguros, ambiente acolhedor e atendimento individualizado com foco em resultados reais.',
    ctaLabel: 'Agendar Avaliação no WhatsApp',
    whatsappMessage: (nome) =>
      `Olá! Vi o site da ${nome} e gostaria de agendar uma avaliação.`,
    coverImage:
      'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=1400&q=80',
    secondaryImage:
      'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=900&q=80',
    palette: {
      bg: '#fdfaf8',
      surface: '#ffffff',
      surfaceAlt: '#f7efe9',
      text: '#231815',
      textMuted: '#6d5b54',
      primary: '#b76e5c',
      primaryText: '#ffffff',
      accent: '#16a34a',
      border: 'rgba(183,110,92,0.16)',
      heroOverlay:
        'linear-gradient(105deg, rgba(35,24,21,0.88) 0%, rgba(35,24,21,0.72) 55%, rgba(35,24,21,0.42) 100%)',
      isDark: false,
    },
    servicesTitle: 'Tratamentos & Procedimentos',
    servicesSubtitle: 'Cuidados sob medida pensados para seu bem-estar, autoestima e praticidade.',
    services: [
      {
        title: 'Limpeza de Pele Profunda',
        description:
          'Remoção de impurezas, hidratação intensiva e revitalização facial com dermocosméticos.',
        highlight: 'Renovação',
      },
      {
        title: 'Design de Sobrancelhas & Cílios',
        description:
          'Mapeamento facial harmônico, henna ou brow lamination para valorizar o olhar.',
        highlight: 'Mais procurado',
      },
      {
        title: 'Drenagem & Estética Corporal',
        description:
          'Massagens modeladoras e drenagem linfática para redução de medidas e alívio de inchaço.',
        highlight: 'Bem-estar',
      },
      {
        title: 'Manicure, Pedicure & Spa',
        description:
          'Esmaltação de longa duração, cutilagem delicada e cuidados completos para mãos e pés.',
        highlight: 'Cuidado diário',
      },
    ],
    differentials: [
      { title: 'Avaliação Individual', detail: 'Indicação do procedimento ideal para o seu objetivo.' },
      { title: 'Ambiente Aconchegante', detail: 'Conforto, pontualidade e atendimento humanizado.' },
      { title: 'Clientes Satisfeitas', detail: 'Nota máxima nas avaliações reais do Google.' },
    ],
  },
  oficina: {
    key: 'oficina',
    label: 'Centro Automotivo & Oficina',
    tagline: 'Diagnóstico honesto, serviço garantido e entrega no prazo',
    subheadline:
      'Manutenção preventiva e corretiva com transparência total no orçamento e peças de procedência.',
    ctaLabel: 'Solicitar Orçamento no WhatsApp',
    whatsappMessage: (nome) =>
      `Olá! Vi o site da ${nome} e gostaria de solicitar um orçamento para meu veículo.`,
    coverImage:
      'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=1400&q=80',
    secondaryImage:
      'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=900&q=80',
    palette: {
      bg: '#0b111a',
      surface: '#121b28',
      surfaceAlt: '#192536',
      text: '#f1f5f9',
      textMuted: '#94a3b8',
      primary: '#f59e0b',
      primaryText: '#0f172a',
      accent: '#22c55e',
      border: 'rgba(148,163,184,0.16)',
      heroOverlay:
        'linear-gradient(105deg, rgba(11,17,26,0.95) 0%, rgba(11,17,26,0.82) 55%, rgba(11,17,26,0.52) 100%)',
      isDark: true,
    },
    servicesTitle: 'Serviços Automotivos',
    servicesSubtitle: 'Tecnologia de diagnóstico e mecânica especializada para rodar com segurança.',
    services: [
      {
        title: 'Revisão Preventiva Completa',
        description:
          'Checagem de óleo, filtros, correias, fluidos e itens de segurança antes de viajar ou no dia a dia.',
        highlight: 'Prevenção',
      },
      {
        title: 'Diagnóstico por Scanner',
        description:
          'Leitura eletrônica precisa de injeção, sensores e falhas no painel sem trocas desnecessárias.',
        highlight: 'Precisão',
      },
      {
        title: 'Freios, Suspensão & Direção',
        description:
          'Troca de pastilhas, discos, amortecedores e alinhamento técnico para estabilidade total.',
        highlight: 'Segurança',
      },
      {
        title: 'Mecânica Geral & Embreagem',
        description:
          'Reparos em motor, arrefecimento, sistema elétrico e câmbio com garantia de serviço.',
        highlight: 'Garantia',
      },
    ],
    differentials: [
      { title: 'Orçamento Transparente', detail: 'Explicação clara do defeito antes de executar qualquer troca.' },
      { title: 'Agilidade no Atendimento', detail: 'Envie o sintoma ou foto pelo WhatsApp e agilize a vaga.' },
      { title: 'Confiança Regional', detail: 'Motoristas da cidade recomendam no Google.' },
    ],
  },
  clinica: {
    key: 'clinica',
    label: 'Clínica & Saúde',
    tagline: 'Atendimento humanizado e cuidado completo com a sua saúde',
    subheadline:
      'Estrutura moderna, equipe qualificada e agendamento rápido pelo WhatsApp para você e sua família.',
    ctaLabel: 'Marcar Consulta no WhatsApp',
    whatsappMessage: (nome) =>
      `Olá! Vi o site da ${nome} e gostaria de agendar uma consulta.`,
    coverImage:
      'https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=1400&q=80',
    secondaryImage:
      'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=900&q=80',
    palette: {
      bg: '#f6fafb',
      surface: '#ffffff',
      surfaceAlt: '#eaf4f6',
      text: '#0f252e',
      textMuted: '#4e6772',
      primary: '#0f766e',
      primaryText: '#ffffff',
      accent: '#16a34a',
      border: 'rgba(15,118,110,0.14)',
      heroOverlay:
        'linear-gradient(105deg, rgba(10,36,42,0.9) 0%, rgba(10,36,42,0.75) 55%, rgba(10,36,42,0.45) 100%)',
      isDark: false,
    },
    servicesTitle: 'Áreas de Atendimento',
    servicesSubtitle: 'Cuidado técnico atualizado com foco no conforto e bem-estar do paciente.',
    services: [
      {
        title: 'Consultas & Avaliações',
        description:
          'Atendimento detalhado sem pressa, com plano de cuidado claro desde a primeira visita.',
        highlight: 'Atenção total',
      },
      {
        title: 'Procedimentos Especializados',
        description:
          'Equipamentos modernos e protocolos seguros para diagnósticos e tratamentos eficazes.',
        highlight: 'Tecnologia',
      },
      {
        title: 'Prevenção & Acompanhamento',
        description:
          'Retornos programados e orientações práticas para manter sua saúde sempre em dia.',
        highlight: 'Cuidado contínuo',
      },
      {
        title: 'Atendimento Familiar',
        description:
          'Horários flexíveis e acolhimento dedicado para adultos, jovens e idosos.',
        highlight: 'Humanizado',
      },
    ],
    differentials: [
      { title: 'Agendamento Direto', detail: 'Tire dúvidas sobre horários e convênios em minutos no WhatsApp.' },
      { title: 'Biossegurança Rigorosa', detail: 'Ambiente limpo, confortável e dentro das normas técnicas.' },
      { title: 'Pacientes Satisfeitos', detail: 'Excelente reputação construída no atendimento diário.' },
    ],
  },
  restaurante: {
    key: 'restaurante',
    label: 'Gastronomia & Sabores',
    tagline: 'Ingredientes selecionados e sabor que conquista no primeiro pedido',
    subheadline:
      'Pratos preparados na hora, atendimento rápido e pedidos ou reservas sem complicação pelo WhatsApp.',
    ctaLabel: 'Pedir ou Reservar no WhatsApp',
    whatsappMessage: (nome) =>
      `Olá! Vi o site do ${nome} e gostaria de ver o cardápio / fazer um pedido.`,
    coverImage:
      'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1400&q=80',
    secondaryImage:
      'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80',
    palette: {
      bg: '#140f0d',
      surface: '#1f1714',
      surfaceAlt: '#2a1f1b',
      text: '#faf5f0',
      textMuted: '#c7b8b0',
      primary: '#ea580c',
      primaryText: '#ffffff',
      accent: '#22c55e',
      border: 'rgba(255,255,255,0.1)',
      heroOverlay:
        'linear-gradient(105deg, rgba(20,15,13,0.94) 0%, rgba(20,15,13,0.8) 55%, rgba(20,15,13,0.5) 100%)',
      isDark: true,
    },
    servicesTitle: 'Destaques da Casa',
    servicesSubtitle: 'Perfeito para almoço, jantar especial ou pedir no conforto de casa.',
    services: [
      {
        title: 'Pratos & Porções Especiais',
        description:
          'Receitas da casa preparadas diariamente com tempero fresco e porções bem servidas.',
        highlight: 'Sabor da casa',
      },
      {
        title: 'Delivery & Retirada Rápida',
        description:
          'Peça direto pelo WhatsApp sem taxas extras de aplicativo e receba quentinho.',
        highlight: 'Sem taxa de app',
      },
      {
        title: 'Reservas para Grupos & Famílias',
        description:
          'Garanta sua mesa para aniversários, encontros e finais de semana com agilidade.',
        highlight: 'Ambiente acolhedor',
      },
      {
        title: 'Bebidas & Sobremesas',
        description:
          'Seleção especial de bebidas geladas e sobremesas artesanais para completar a experiência.',
        highlight: 'Combinação ideal',
      },
    ],
    differentials: [
      { title: 'Pedido Direto no WhatsApp', detail: 'Atendimento rápido direto com a equipe da casa.' },
      { title: 'Qualidade Constante', detail: 'Insumos frescos selecionados todos os dias.' },
      { title: 'Aprovado na Região', detail: 'Nota alta e elogios reais de quem já provou.' },
    ],
  },
  default: {
    key: 'default',
    label: 'Atendimento Especializado',
    tagline: 'Qualidade reconhecida e atendimento direto pelo WhatsApp',
    subheadline:
      'Soluções sob medida para você economizar tempo, contar com profissionais dedicados e resolver tudo sem burocracia.',
    ctaLabel: 'Chamar no WhatsApp Agora',
    whatsappMessage: (nome) =>
      `Olá! Vi o site da ${nome} e gostaria de mais informações.`,
    coverImage:
      'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1400&q=80',
    secondaryImage:
      'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=900&q=80',
    palette: {
      bg: '#f8fafc',
      surface: '#ffffff',
      surfaceAlt: '#eef2ff',
      text: '#0f172a',
      textMuted: '#475569',
      primary: '#2563eb',
      primaryText: '#ffffff',
      accent: '#16a34a',
      border: 'rgba(15,23,42,0.1)',
      heroOverlay:
        'linear-gradient(105deg, rgba(15,23,42,0.92) 0%, rgba(15,23,42,0.78) 55%, rgba(15,23,42,0.48) 100%)',
      isDark: false,
    },
    servicesTitle: 'Como Podemos Ajudar',
    servicesSubtitle: 'Atendimento ágil, transparente e focado na sua satisfação.',
    services: [
      {
        title: 'Atendimento Personalizado',
        description:
          'Entendemos exatamente o que você precisa para entregar a solução certa já no primeiro contato.',
        highlight: 'Sob medida',
      },
      {
        title: 'Orçamento Sem Burocracia',
        description:
          'Envie sua dúvida pelo WhatsApp e receba retorno rápido com clareza de prazos e valores.',
        highlight: 'Agilidade',
      },
      {
        title: 'Qualidade Comprovada',
        description:
          'Processos organizados e capricho nos detalhes reconhecidos pelos clientes locais.',
        highlight: 'Confiança',
      },
      {
        title: 'Suporte Local Próximo',
        description:
          'Facilidade de localização, horários flexíveis e acompanhamento direto com nossa equipe.',
        highlight: 'Proximidade',
      },
    ],
    differentials: [
      { title: 'Contato Direto', detail: 'Fale com nossa equipe em segundos pelo WhatsApp.' },
      { title: 'Compromisso com Prazo', detail: 'Pontualidade e seriedade em cada atendimento.' },
      { title: 'Reputação no Google', detail: 'Avaliações reais de clientes que recomendam nosso trabalho.' },
    ],
  },
};

export function resolveNicheTheme(niche?: string | null): NicheThemeConfig {
  const clean = (niche || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

  if (clean.includes('barbear')) return NICHE_CONFIGS.barbearia;
  if (
    clean.includes('estetica') ||
    clean.includes('salao') ||
    clean.includes('beleza') ||
    clean.includes('spa')
  ) {
    return NICHE_CONFIGS.estetica;
  }
  if (clean.includes('oficina') || clean.includes('mecanica') || clean.includes('auto')) {
    return NICHE_CONFIGS.oficina;
  }
  if (
    clean.includes('clinica') ||
    clean.includes('odonto') ||
    clean.includes('medic') ||
    clean.includes('fisio')
  ) {
    return NICHE_CONFIGS.clinica;
  }
  if (
    clean.includes('restaurante') ||
    clean.includes('pizzaria') ||
    clean.includes('hamburguer') ||
    clean.includes('lanchonete')
  ) {
    return NICHE_CONFIGS.restaurante;
  }
  return NICHE_CONFIGS[clean] ?? NICHE_CONFIGS.default;
}
