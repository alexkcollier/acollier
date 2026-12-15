import type en from '../en';

type LangSchema = typeof en;

export default <LangSchema>{
  common: {
    contact: 'Travaillons ensemble',
    name: 'Alex Collier',
    translationMissing:
      "Désolé, cette section n'est pas encore disponible en français.",
    postTranslationMissing:
      "Désolé, cet article n'est pas encore disponible en français. Voici la version anglaise.",
    title: 'Design Engineer',
    seeMyWork: 'Voir mes projets',
    viewAllWork: 'Voir tous les projets',
  },
  colorSwitcher: {
    switchToMode: 'Passer en mode {mode}',
    dark: 'sombre',
    light: 'clair',
  },
  navigation: {
    main: 'Principale',
    home: 'Accueil',
    settings: 'Paramètres',
    language: 'Langue',
    theme: 'Thème',
    themeLight: 'Clair',
    themeDark: 'Sombre',
    about: 'À propos',
    work: 'Projets',
    contact: 'Contact',
  },
  home: {
    headline:
      "Moi, c'est Alex. Je crée des produits numériques et des systèmes de design.",
    intro:
      "Plus de 10 ans en appareils médicaux, produits B2B et expériences d'IA.",
    askHeading: 'Pose une question sur mon travail',
    tag: "Moi, c'est Alex. Je donne forme aux expériences {0}.",
    experienceType: 'réfléchies',
  },
  about: {
    metaTitle: 'À propos',
    mainHeading: 'À propos',
    blurb:
      "Je travaille à la jonction du design et du développement front-end. Une décennie à livrer des interfaces de production, des systèmes de design et des expériences produit en IA, de l'architecture de tokens aux bibliothèques de composants jusqu'aux interfaces LLM conversationnelles et agentiques.",
    resume: 'CV',
    resumeDownload: 'Télécharger mon CV',
    experienceHeading: 'Expérience professionnelle',
    educationHeading: 'Éducation',
    bcomm: 'Baccalauréat en commerce, commerce international et marketing',
    toPresentDate: 'au présent',
    toDate: 'à',
    skillsHeading: 'Compétences',
    linksHeading: 'Liens',
  },
  contact: {
    metaTitle: 'Contact',
    mainHeading: 'Envie de collaborer ?',
    mainHeadingLine2: 'Écris-moi.',
    thankYouHeading: 'Merci',
    thankYouMessage: 'Ton message a été envoyé',
    thankYouMessageLine2: 'Je reviendrai vers toi dans les prochaines 48h.',
    contactFormNameLabel: 'Nom',
    contactFormEmailLabel: 'Adresse courriel',
    contactFormMessageLabel: 'Message',
    contactFormErrorMessage:
      "Une erreur s'est produite et ton message n'a pas pu être envoyé. Essaie de nouveau ou contacte-moi sur",
    send: 'Envoyer',
  },
  work: {
    intro:
      'Du design et du développement front-end pour des produits d’IA, des systèmes de design et des interfaces riches en données.',
    archive: 'Projets antérieurs',
    role: 'Rôle',
    company: 'Entreprise',
    period: 'Période',
    outcomes: 'Résultats',
    present: 'aujourd’hui',
    askAboutProject: 'Poser une question sur ce projet',
    askAboutProjectPrompt: 'Parle-moi davantage de {title}',
    previous: 'Précédent',
    next: 'Suivant',
    sectionProgress: 'Section {current} sur {total}',
    sections: 'Sections',
    metaTitle: 'Projets',
    mainHeading: 'Projets',
    clickToZoom: 'Cliquer pour développer 🔎',
    clickAnywhereToClose: 'Cliquer ou ESC pour fermer ❌',
    onThisPage: 'Sur cette page',
    tags: 'Tags',
    builtWith: 'Réalisé avec',
    links: 'Liens',
  },
  chat: {
    formLabel: 'Clavardage',
    placeholder: "Qu'est-ce que tu aimerais savoir ?",
    reply: 'Répondre',
    send: 'Envoyer',
    stop: 'Arrêter',
    startOver: 'Nouvelle conversation',
    askAboutPage: 'Pose une question sur ce projet',
    logged:
      "Les conversations sont enregistrées. N'y inscris aucun renseignement personnel ou confidentiel.",
    scrollToEnd: 'Défiler vers le bas',
    thinking: 'En train de réfléchir…',
    stopped: 'Arrêté.',
    failed: "Quelque chose s'est mal passé.",
    tooFast: 'Trop de messages de suite. Attends une minute.',
    tooLong:
      'Cette conversation a atteint sa limite. Commences-en une nouvelle pour continuer.',
    retry: 'Réessayer',
    you: 'Tu',
    assistant: 'Assistant',
    featuredWork: 'Ou, vas directement à mes projets :',
    sidebarToggle: "Afficher ou masquer l'assistant",
  },
};
