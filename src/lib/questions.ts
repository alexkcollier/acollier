import type { Locale } from './i18n';

/**
 * Questions to start a conversation with. Each one has a specific answer in
 * the case studies or the assistant's prompt, and asks for what a page doesn't
 * say at a glance: a decision, a change of mind, a trade-off. When the content
 * changes, check that they can still be answered.
 */

// Home's three fit on one line in English; keep them that short.
type Questions = readonly [string, string, string];

const pages = {
  home: {
    en: [
      'What AI products has Alex designed?',
      'How much code does Alex write?',
      'What has user testing changed?',
    ],
    fr: [
      "Qu'est-ce qu'Alex a conçu pour des produits d'IA ?",
      'Quelle part du code Alex écrit-il ?',
      "Qu'est-ce que les tests ont changé ?",
    ],
  },
  work: {
    en: [
      'Which project should I read first?',
      'Which projects did Alex both design and build?',
      'What did Alex decide to cut, and why?',
    ],
    fr: [
      'Par quel projet commencer ?',
      'Quels projets Alex a-t-il à la fois conçus et développés ?',
      "Qu'est-ce qu'Alex a choisi de retirer, et pourquoi ?",
    ],
  },
  about: {
    en: [
      'What makes a project go well for Alex?',
      'What did Alex own at Keatext?',
      'What does Alex make away from a screen?',
    ],
    fr: [
      "Qu'est-ce qui fait qu'un projet va bien pour Alex ?",
      'De quoi Alex était-il responsable chez Keatext ?',
      "Qu'est-ce qu'Alex fabrique loin des écrans ?",
    ],
  },
} satisfies Record<string, Record<Locale, Questions>>;

/** By `translationKey`. */
const projects: Record<string, Record<Locale, Questions>> = {
  'agentic-analysis-report': {
    en: [
      'What changed after customers tried the prototype?',
      'Why does the report say “impact” and not “elasticity”?',
      'How does the chat make waiting feel natural?',
    ],
    fr: [
      "Qu'est-ce qui a changé après les essais du prototype avec des clients ?",
      "Pourquoi le rapport parle-t-il d'« impact » et non d'« élasticité » ?",
      "Comment le clavardage rend-il l'attente naturelle ?",
    ],
  },
  'focus-recommendations': {
    en: [
      'How do you show correlation without explaining it?',
      'What went wrong with the first version of the rings?',
      'Why did Alex plan to retire this feature?',
    ],
    fr: [
      "Comment montrer une corrélation sans avoir à l'expliquer ?",
      "Qu'est-ce qui clochait dans la première version des anneaux ?",
      'Pourquoi Alex a-t-il planifié le retrait de cette fonctionnalité ?',
    ],
  },
  'customizable-dashboard': {
    en: [
      'Why is editing the layout a separate mode?',
      'How do you keep 20 chart colours distinct?',
      'Why remove the global filter, then bring one back?',
    ],
    fr: [
      'Pourquoi modifier la disposition dans un mode séparé ?',
      'Comment garder 20 couleurs de graphique distinctes ?',
      'Pourquoi retirer le filtre global, puis en ramener un ?',
    ],
  },
  schedio: {
    en: [
      'Why build a design system for such a small company?',
      'How did a Vue design system help a Windows app?',
      'Why did the documentation stay in Storybook?',
    ],
    fr: [
      'Pourquoi créer un système de design pour une si petite entreprise ?',
      'Comment un système de design Vue a-t-il aidé une application Windows ?',
      'Pourquoi la documentation est-elle restée dans Storybook ?',
    ],
  },
  'environmental-testing-app': {
    en: [
      'How do you monitor several devices over one-to-one Bluetooth?',
      'What did hallway tests change?',
      'What was still unsolved when the project ended?',
    ],
    fr: [
      'Comment surveiller plusieurs appareils quand le Bluetooth se connecte un à un ?',
      "Qu'est-ce que les tests de couloir ont changé ?",
      "Qu'est-ce qui restait à régler à la fin du projet ?",
    ],
  },
  'dna-test-ui': {
    en: [
      'How did designing for the FDA shape the process?',
      "Why didn't it get the CLIA waiver?",
      'How does the interface prevent mistakes mid-test?',
    ],
    fr: [
      'Comment les exigences de la FDA ont-elles influencé la démarche ?',
      "Pourquoi n'a-t-il pas obtenu la dispense CLIA ?",
      "Comment l'interface évite-t-elle les erreurs pendant un test ?",
    ],
  },
};

export type QuestionPage = keyof typeof pages;

export const questionsForPage = (
  page: QuestionPage,
  locale: Locale,
): Questions => pages[page][locale];

/** A project without its own gets the ones for the work as a whole. */
export const questionsForProject = (key: string, locale: Locale): Questions =>
  (projects[key] ?? pages.work)[locale];
