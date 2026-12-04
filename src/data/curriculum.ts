export interface SubjectDefinition {
  id: string;
  name: string;
  code: string;
  category: string;
  color: string;
}

export interface CurriculumChapter {
  subject?: string;
  chapter: string;
  notions: string[];
}

export const SUBJECTS: SubjectDefinition[] = [
  { id: 'maths', name: 'Mathématiques', code: 'MATH', category: 'Sciences', color: 'indigo' },
  { id: 'physique', name: 'Physique', code: 'PHYS', category: 'Sciences', color: 'blue' },
  { id: 'chimie', name: 'Chimie', code: 'CHIM', category: 'Sciences', color: 'cyan' },
  { id: 'svt', name: 'SVT', code: 'SVT', category: 'Sciences', color: 'emerald' },
  { id: 'info', name: 'Informatique', code: 'INFO', category: 'Sciences', color: 'violet' },
  { id: 'francais', name: 'Français', code: 'FRAN', category: 'Langues & Humanités', color: 'amber' },
  { id: 'anglais', name: 'Anglais', code: 'ANGL', category: 'Langues & Humanités', color: 'rose' },
  { id: 'mandarin', name: 'Mandarin', code: 'MAND', category: 'Langues & Humanités', color: 'red' },
  { id: 'allemand', name: 'Allemand', code: 'ALLM', category: 'Langues & Humanités', color: 'orange' },
  { id: 'italien', name: 'Italien', code: 'ITAL', category: 'Langues & Humanités', color: 'teal' },
];

export const CLASS_LEVELS: string[] = [
  '6e',
  '5e',
  '4e',
  '3e',
  'Seconde LE',
  'Seconde S',
  'Première A1',
  'Première A2',
  'Première B',
  'Première S',
  'Terminale A1',
  'Terminale A2',
  'Terminale B',
  'Terminale C',
  'Terminale D',
];

export const STREAM_MAP: Record<string, string> = {
  '6e': 'Collège',
  '5e': 'Collège',
  '4e': 'Collège',
  '3e': 'Collège',
  'Seconde LE': 'LE',
  'Seconde S': 'S',
  'Première A1': 'A1',
  'Première A2': 'A2',
  'Première B': 'B',
  'Première S': 'S',
  'Terminale A1': 'A1',
  'Terminale A2': 'A2',
  'Terminale B': 'B',
  'Terminale C': 'C',
  'Terminale D': 'D',
};

export const REGISTRATION_CLASS_OPTIONS = [
  { value: '6e', label: '6ème (Collège)' },
  { value: '5e', label: '5ème (Collège)' },
  { value: '4e', label: '4ème (Collège)' },
  { value: '3e', label: '3ème (Collège)' },
  { value: 'Seconde LE', label: 'Seconde Lettres & Éco' },
  { value: 'Seconde S', label: 'Seconde Scientifique (S)' },
  { value: 'Première S', label: 'Première Scientifique (S)' },
  { value: 'Terminale C', label: 'Terminale C (Maths-Physique)' },
  { value: 'Terminale D', label: 'Terminale D (Sciences Exp.)' },
];

export const MATH_CURRICULUM: Record<string, CurriculumChapter[]> = {
  '6e': [
    {
      chapter: 'Arithmétique & Nombres décimaux',
      notions: [
        'Nombres entiers naturels et multiples',
        'Diviseurs et caractères de divisibilité (2, 5, 3, 9, 10)',
        'Nombres décimaux arithmétiques (lecture, écriture, comparaison, demi-droite graduée)',
        'Addition, soustraction et multiplication des nombres décimaux',
        'Division des nombres décimaux et calculs avec 10, 100, 0.1',
      ],
    },
    {
      chapter: 'Géométrie & Mesures du Plan',
      notions: [
        'Droites, demi-droites, segments [AB] et longueurs',
        'Droites perpendiculaires et parallèles',
        'Cercle, périmètre et aire du disque',
        'Angles (particuliers, adjacents, mesure en degré)',
        'Milieu et médiatrice d’un segment',
      ],
    },
    {
      chapter: 'Espace, Fractions & Proportionnalité',
      notions: [
        'Pavé droit et cube (description, aire, volume)',
        'Fractions (différentes écritures, simplification, écriture fractionnaire)',
        'Triangles et quadrilatères (angles, triangles superposables, parallélogramme, losange, carré)',
        'Proportionnalité (tableaux, coefficient, pourcentage, échelle)',
        'Cylindre droit, bissectrice d’un angle et nombres décimaux relatifs (Z et D)',
        'Figures symétriques par rapport à un point ou une droite',
      ],
    },
  ],
  '5e': [
    {
      chapter: 'Symétries & Nombres décimaux relatifs',
      notions: [
        'Figures symétriques par rapport à un point et propriétés',
        'Nombres décimaux relatifs (comparaison, somme, différence)',
        'Distance sur une droite graduée',
        'Priorités opératoires et distributivité',
      ],
    },
    {
      chapter: 'Fractions & Proportionnalité',
      notions: [
        'Addition et soustraction de fractions',
        'Multiplication de fractions',
        'Proportionnalité, pourcentages et échelles',
        'Statistiques et représentations graphiques',
      ],
    },
    {
      chapter: 'Géométrie plane & Prisme droit',
      notions: [
        'Triangles (somme des angles, inégalité triangulaire)',
        'Parallélogramme et parallélogrammes particuliers',
        'Prisme droit et cylindre de révolution (patron, volume)',
      ],
    },
  ],
  '4e': [
    {
      chapter: 'Nombres relatifs & Puissances',
      notions: [
        'Produit et quotient de nombres relatifs',
        'Puissances d’exposant positif et négatif',
        'Écriture scientifique',
        'Calcul littéral et développement',
      ],
    },
    {
      chapter: 'Théorème de Pythagore & Géométrie',
      notions: [
        'Théorème de Pythagore et réciproque',
        'Cosinus d’un angle aigu',
        'Translations et rotations',
        'Pyramides et cônes de révolution',
      ],
    },
  ],
  '3e': [
    {
      chapter: 'Calcul littéral, Racines & Équations',
      notions: [
        'Calcul littéral, identités remarquables et factorisation',
        'Racines carrées et calcul numérique',
        'Équations et inéquations dans R',
        'Systèmes d’équations du 1er degré',
      ],
    },
    {
      chapter: 'Thalès, Trigonométrie & Vecteurs',
      notions: [
        'Théorème de Thalès et trigonométrie (cos, sin, tan)',
        'Coordonnées de vecteurs et équations de droite',
        'Applications affines et fonctions',
        'Statistiques et probabilités',
        'Pyramides et cônes de révolution',
      ],
    },
  ],
  'Seconde S': [
    {
      chapter: 'Calcul dans R & Fonctions',
      notions: [
        'Ensembles de nombres (N ⊂ Z ⊂ Q ⊂ R) et calculs',
        'Généralités sur les fonctions et étude graphique',
        'Polynômes du second degré et factorisation',
        'Équations et inéquations dans R',
      ],
    },
    {
      chapter: 'Géométrie, Vecteurs & Statistiques',
      notions: [
        'Géométrie plane, vecteurs et coordonnées',
        'Dénombrement et statistiques (étendue, quartiles, médiane)',
        'Géométrie dans l’espace et algorithmique Python',
      ],
    },
  ],
  'Première S': [
    {
      chapter: 'Analyse & Dérivation',
      notions: [
        'Raisonnement logique et récurrence',
        'Polynômes du second degré et discriminant',
        'Généralités sur les fonctions et limites',
        'Suites arithmétiques et géométriques',
        'Dérivation, nombre dérivé et tangente',
      ],
    },
    {
      chapter: 'Probabilités & Géométrie',
      notions: [
        'Dénombrement et probabilités conditionnelles',
        'Statistiques et fluctuation d’échantillonnage',
        'Produit scalaire et trigonométrie',
      ],
    },
  ],
  'Terminale C': [
    {
      chapter: 'Analyse, Suites & Intégration',
      notions: [
        'Suites numériques et récurrence',
        'Limites, continuité et théorème des valeurs intermédiaires',
        'Dérivation et étude de fonctions (ln, exp, puissances)',
        'Calcul intégral et primitives',
        'Équations différentielles (1er et 2nd ordre)',
      ],
    },
    {
      chapter: 'Complexes, Probabilités & Espace',
      notions: [
        'Nombres complexes (forme algébrique et trigonométrique)',
        'Probabilités (loi binomiale, espérance, variance)',
        'Géométrie dans l’espace (produit vectoriel, plans) et coniques',
      ],
    },
  ],
  'Terminale D': [
    {
      chapter: 'Analyse & Fonctions',
      notions: [
        'Suites numériques et récurrence',
        'Limites, continuité et théorème des valeurs intermédiaires',
        'Fonctions logarithme népérien et exponentielle',
        'Calcul intégral et primitives',
        'Équations différentielles',
      ],
    },
    {
      chapter: 'Complexes & Probabilités',
      notions: [
        'Nombres complexes et transformations',
        'Probabilités conditionnelles et loi binomiale',
        'Statistiques à deux variables',
      ],
    },
  ],
};

export const SUBJECT_CURRICULUM: Record<string, CurriculumChapter[]> = {
  Mathématiques: [
    {
      subject: 'Mathématiques',
      chapter: 'Troisième (Brevet / BEPC) : Arithmétique, Thalès et Vecteurs',
      notions: [
        'Statistiques et probabilités',
        'Calcul littéral, identités remarquables et factorisation',
        'Racines carrées et calcul numérique',
        'Théorème de Thalès et trigonométrie (cos, sin, tan)',
        'Équations et inéquations dans R',
        'Coordonnées de vecteurs et équations de droite',
        'Applications affines et fonctions',
        'Pyramides et cônes de révolution',
      ],
    },
    {
      subject: 'Mathématiques',
      chapter: 'Seconde (LE & STMG / S & STI) : Fonctions et Polynômes',
      notions: [
        'Ensembles de nombres (N ⊂ Z ⊂ Q ⊂ R) et calculs',
        'Généralités sur les fonctions et étude graphique',
        'Géométrie plane, vecteurs et coordonnées',
        'Dénombrement et statistiques (étendue, quartiles, médiane)',
        'Polynômes du second degré et factorisation',
        'Équations et inéquations dans R',
        "Géométrie dans l'espace et algorithmique Python",
      ],
    },
    {
      subject: 'Mathématiques',
      chapter: 'Première (A1, A2, B, S, SI) : Dérivation, Suites et Probabilités',
      notions: [
        'Raisonnement logique et récurrence',
        'Polynômes du second degré et discriminant',
        'Généralités sur les fonctions et limites',
        'Suites arithmétiques et géométriques',
        'Dérivation, nombre dérivé et tangente',
        'Dénombrement et probabilités conditionnelles',
        "Statistiques et fluctuation d'échantillonnage",
        'Produit scalaire et trigonométrie',
      ],
    },
    {
      subject: 'Mathématiques',
      chapter: 'Terminale (A1, A2, C, D, SI) : Analyse, Complexes et Intégrales',
      notions: [
        'Nombres complexes (forme algébrique et trigonométrique)',
        'Suites numériques et récurrence',
        'Limites, continuité et théorème des valeurs intermédiaires',
        'Dérivation et étude de fonctions (ln, exp, puissances)',
        'Calcul intégral et primitives',
        'Équations différentielles (1er et 2nd ordre)',
        'Probabilités (loi binomiale, espérance, variance)',
        "Géométrie dans l'espace (produit vectoriel, plans) et coniques",
      ],
    },
  ],
  Physique: [
    {
      subject: 'Physique',
      chapter: 'Mécanique Newtonienne',
      notions: [
        'Vecteur vitesse et accélération',
        'Deuxième loi de Newton',
        'Mouvement dans un champ de pesanteur uniforme',
        'Aspects énergétiques',
      ],
    },
    {
      subject: 'Physique',
      chapter: 'Ondes et Signaux',
      notions: [
        'Ondes mécaniques progressives',
        'Diffraction et interférences',
        'Effet Doppler',
        'Lunette astronomique',
      ],
    },
    {
      subject: 'Physique',
      chapter: 'Thermodynamique',
      notions: [
        'Transferts thermiques',
        'Premier principe de la thermodynamique',
        "Bilan d'énergie pour un système",
      ],
    },
  ],
  Chimie: [
    {
      subject: 'Chimie',
      chapter: 'Transformations Acide-Base',
      notions: [
        'Définition de Brønsted',
        "pH et autoprotolyse de l'eau",
        "Constante d'acidité Ka et diagramme de prédominance",
        'Dosages par titrage',
      ],
    },
    {
      subject: 'Chimie',
      chapter: 'Cinétique Chimique',
      notions: [
        'Vitesse volumique de disparition',
        'Facteurs cinétiques',
        'Temps de demi-réaction',
        "Loi de vitesse d'ordre 1",
      ],
    },
    {
      subject: 'Chimie',
      chapter: 'Chimie Organique et Synthèse',
      notions: [
        'Groupes caractéristiques',
        "Rendement d'une synthèse",
        'Spectroscopie IR et RMN',
      ],
    },
  ],
  SVT: [
    {
      subject: 'SVT',
      chapter: 'Génétique et Évolution',
      notions: [
        'Méiose et brassages génétiques',
        'Anomalies chromosomiques',
        'Diversification des génomes',
        'Sélection naturelle',
      ],
    },
    {
      subject: 'SVT',
      chapter: 'Immunologie',
      notions: [
        'Immunité innée et réaction inflammatoire',
        'Immunité adaptative (lymphocytes B et T)',
        'Vaccination et mémoire immunitaire',
      ],
    },
  ],
  Informatique: [
    {
      subject: 'Informatique',
      chapter: 'Algorithmique et Structures',
      notions: [
        'Complexité temporelle',
        'Piles, files et dictionnaires',
        'Arbres binaires',
        'Algorithmes de tri et recherche',
      ],
    },
    {
      subject: 'Informatique',
      chapter: 'Programmation Web et Réseaux',
      notions: [
        'Protocole HTTP et requêtes',
        'Modèle relationnel et requêtes SQL',
        'Routage IP',
      ],
    },
  ],
  Français: [
    {
      subject: 'Français',
      chapter: 'Méthodologie du Bac',
      notions: [
        'Dissertation sur œuvre',
        'Commentaire linéaire',
        'Grammaire et syntaxe',
        'Procédés stylistiques et rhétoriques',
      ],
    },
    {
      subject: 'Français',
      chapter: "Le Théâtre et l'Argumentation",
      notions: [
        'Tragédie classique vs Drame',
        'Double énonciation théâtrale',
        'Stratégies persuasives et polémiques',
      ],
    },
  ],
  Anglais: [
    {
      subject: 'Anglais',
      chapter: 'Grammaire et Syntaxe',
      notions: [
        'Present Perfect vs Simple Past',
        'Voix passive et causatif',
        'Modaux et probabilité',
        'Conditionnels et subjonctif',
      ],
    },
    {
      subject: 'Anglais',
      chapter: 'Expression Écrite et Orale',
      notions: [
        'Essay writing structure',
        'Connecteurs logiques formels',
        'Debating techniques and vocabulary',
      ],
    },
  ],
  Mandarin: [
    {
      subject: 'Mandarin',
      chapter: 'Grammaire et Caractères',
      notions: [
        'Ordre des constituants (S-T-L-V-O)',
        "Particules d'aspect (Le, Guo, Zhe)",
        'Caractères HSK 3-4',
        'Phrases avec Ba et Bei',
      ],
    },
  ],
  Allemand: [
    {
      subject: 'Allemand',
      chapter: 'Grammaire Fondamentale',
      notions: [
        'Déclinaisons (Nominatif, Accusatif, Datif, Génitif)',
        'Subordonnées et place du verbe',
        'Passif et verbes de modalité',
      ],
    },
  ],
  Italien: [
    {
      subject: 'Italien',
      chapter: 'Syntaxe et Conjugaison',
      notions: [
        'Passato prossimo vs Imperfetto',
        'Subjonctif présent et imparfait',
        'Pronoms combinés',
      ],
    },
  ],
};
