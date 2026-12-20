// Source unique de vérité pour tout le contenu personnel de whoami.yacine-hamadouche.me.
// Modifie librement tes textes FR/EN, questions, voitures, envies, culture et liens sociaux ici.

export type LocaleText = {
  fr: string
  en: string
}

export type CarId = "nsx" | "sf90" | "k39"

export interface CarEntry {
  id: CarId
  make: string
  model: string
  fullName: string
  era: LocaleText
  specLine: LocaleText
  image: string
  alt: LocaleText
  note: LocaleText
}

export type DreamSceneId = "monaco-gp" | "miami" | "snowboard" | "silicon-valley"

export interface DreamEntry {
  id: DreamSceneId
  title: LocaleText
  place: LocaleText
  coords: string
  done: boolean
  summary: LocaleText
  hint: LocaleText
}

export type CultureCategoryId = "music" | "games" | "cinema"

export type CultureItemAsciiId =
  | "don-toliver"
  | "lil-tecca"
  | "quadeca"
  | "destiny-2"
  | "nfs-heat"
  | "warframe"
  | "cars"
  | "baby-driver"
  | "social-network"

export interface CultureItem {
  asciiId: CultureItemAsciiId
  title: string
  meta: LocaleText
  note: LocaleText
}

export interface CultureGroup {
  id: CultureCategoryId
  label: LocaleText
  question: LocaleText
  subNote: LocaleText
  items: CultureItem[]
}

export interface IdentityFact {
  id: string
  label: LocaleText
  value: LocaleText
}

export interface SocialLinkEntry {
  id: string
  label: string
  handle: string | null
  url: string | null // Laisse null pour masquer proprement tant que le lien n'est pas confirmé.
}

export const WHOAMI_DATA = {
  identity: {
    firstName: "Yacine",
    wordmark: "YACINE",
    asciiSignature: "YACINE20005",
    handle: "yacine20005",
    location: "Paris",
    heroLine: {
      fr: "Certified caffeine addict. Développeur le jour, obsédé par les carrosseries des années 90, les circuits et le code créatif.",
      en: "Certified caffeine addict. Developer by day, obsessed with 90s coachwork, racetracks, and creative code.",
    },
    introParagraphs: {
      fr: [
        "Ici, pas de grille de compétences ni de bullets LinkedIn. Juste le côté perso : ce qui me tient éveillé tard le soir, les machines que je regarde trop longtemps et les endroits que je veux cocher.",
        "Chaque visuel ci-dessous réagit à ta souris ou à ton doigt en vrai ASCII calculé dans le navigateur. Souffle sur la vapeur du café, passe les voitures en soufflerie, trace ta ligne dans la neige.",
      ],
      en: [
        "No skills matrix and no LinkedIn bullets here. Just the personal side: what keeps me up late, machines I stare at too long, and places I want to check off.",
        "Every visual below responds to your cursor or thumb in real-time browser ASCII. Blow the espresso steam, put the cars in the wind tunnel, carve your line in the snow.",
      ],
    },
    facts: [
      {
        id: "base",
        label: { fr: "Base", en: "Based in" },
        value: { fr: "Paris, France", en: "Paris, France" },
      },
      {
        id: "fuel",
        label: { fr: "Carburant", en: "Fuel" },
        value: { fr: "Certified caffeine addict", en: "Certified caffeine addict" },
      },
      {
        id: "engine",
        label: { fr: "Moteur visuel", en: "Visual engine" },
        value: { fr: "ASCII en direct · zéro vidéo", en: "Live ASCII · zero video" },
      },
    ] satisfies IdentityFact[],
    portfolioUrlProd: "https://yacine-hamadouche.me",
  },

  questions: {
    identity: {
      fr: "Qui est derrière @yacine20005 ?",
      en: "Who is behind @yacine20005?",
    },
    garage: {
      fr: "Mes trois voitures de rêve ?",
      en: "My top three dream cars?",
    },
    dreams: {
      fr: "Où je rêve d'aller ?",
      en: "Where I dream of going next?",
    },
    cultureIntro: {
      fr: "Qu'est-ce qui tourne en boucle ?",
      en: "What stays on repeat?",
    },
    contact: {
      fr: "On se capte ?",
      en: "Wanna connect?",
    },
  },

  garage: [
    {
      id: "nsx",
      make: "Honda",
      model: "NSX",
      fullName: "Honda NSX",
      era: { fr: "Années 90 · NA1", en: "1990s · NA1" },
      specLine: {
        fr: "V6 3.0L VTEC · 274 ch · Monocoque alu · 1 365 kg",
        en: "3.0L V6 VTEC · 274 hp · Aluminum monocoque · 1,365 kg",
      },
      image: "/whoami-assets/honda-nsx-na1.webp",
      alt: {
        fr: "Profil latéral studio monochrome de la Honda NSX NA1 des années 90.",
        en: "Monochrome studio side profile of the 1990s Honda NSX NA1.",
      },
      note: {
        fr: "Mon numéro un indétrônable. La pureté d'un trait des années 90, une fiabilité Honda et un châssis affûté avec Ayrton Senna.",
        en: "My undisputed number one. Pure 90s proportion, Honda discipline, and a chassis honed alongside Ayrton Senna.",
      },
    },
    {
      id: "sf90",
      make: "Ferrari",
      model: "SF90 Stradale",
      fullName: "Ferrari SF90 Stradale",
      era: { fr: "Hybride · Maranello", en: "Hybrid · Maranello" },
      specLine: {
        fr: "V8 4.0L biturbo + 3 moteurs électriques · 1 000 ch · 2,5 s",
        en: "4.0L twin-turbo V8 + 3 electric motors · 1,000 hp · 2.5 s",
      },
      image: "/whoami-assets/ferrari-sf90-stradale.webp",
      alt: {
        fr: "Profil latéral studio monochrome de la Ferrari SF90 Stradale.",
        en: "Monochrome studio side profile of the Ferrari SF90 Stradale.",
      },
      note: {
        fr: "L'autre extrême : mille chevaux hybrides, une aéro taillée au millimètre et la démesure assumée de Maranello.",
        en: "The opposite extreme: one thousand hybrid horses, razor-cut aero, and unapologetic Maranello scale.",
      },
    },
    {
      id: "k39",
      make: "Kimera",
      model: "K39",
      fullName: "Kimera K39",
      era: { fr: "Hyper-retromod · Groupe 5", en: "Hyper-retromod · Group 5" },
      specLine: {
        fr: "V8 5.0L biturbo Koenigsegg · 1 000 ch · Boîte manuelle 7 · ~1 100 kg",
        en: "5.0L twin-turbo Koenigsegg V8 · 1,000 hp · 7-speed manual · ~1,100 kg",
      },
      image: "/whoami-assets/kimera-k39.webp",
      alt: {
        fr: "Profil latéral studio monochrome de la Kimera K39 inspirée du Groupe 5.",
        en: "Monochrome studio side profile of the Group 5-inspired Kimera K39.",
      },
      note: {
        fr: "Une silhouette Groupe 5 façon Lancia Montecarlo Turbo mariée à un V8 biturbo Koenigsegg et une boîte manuelle. Totalement hors norme.",
        en: "A Group 5 silhouette tribute to the Lancia Montecarlo Turbo paired with a twin-turbo Koenigsegg V8 and a gated manual.",
      },
    },
  ] satisfies CarEntry[],

  dreams: [
    {
      id: "monaco-gp",
      title: { fr: "Grand Prix de Monaco", en: "Monaco F1 Grand Prix" },
      place: { fr: "Principauté de Monaco", en: "Principality of Monaco" },
      coords: "43.7347° N, 7.4206° E",
      done: false,
      summary: {
        fr: "Entendre les voitures résonner entre les rails, de Sainte-Dévote jusqu'à La Rascasse.",
        en: "Hear the cars echo off the barriers from Sainte-Dévote down to La Rascasse.",
      },
      hint: {
        fr: "Bouge le curseur pour pousser le rythme en piste.",
        en: "Move your cursor to push the pace on track.",
      },
    },
    {
      id: "miami",
      title: { fr: "Voyage à Miami", en: "Trip to Miami" },
      place: { fr: "Floride, États-Unis", en: "Florida, USA" },
      coords: "25.7617° N, 80.1918° W",
      done: false,
      summary: {
        fr: "La lumière, les routes côtières, l'architecture Art déco et les nuits sur Ocean Drive.",
        en: "The light, coastal roads, Art Deco lines, and late nights around Ocean Drive.",
      },
      hint: {
        fr: "Effleure l'eau pour créer des vagues.",
        en: "Brush the water to ripple the bay.",
      },
    },
    {
      id: "snowboard",
      title: { fr: "Faire du snowboard", en: "Go snowboarding" },
      place: { fr: "Alpes / Haute montagne", en: "Alpine peaks" },
      coords: "45.9237° N, 6.8694° E",
      done: false,
      summary: {
        fr: "Air glacial, premières descentes, zéro écran et courbatures garanties.",
        en: "Freezing air, first runs down the slope, zero screens, guaranteed sore legs.",
      },
      hint: {
        fr: "Glisse sur la montagne pour tracer ta ligne dans la poudreuse.",
        en: "Drag across the mountain to carve a line in the powder.",
      },
    },
    {
      id: "silicon-valley",
      title: { fr: "Silicon Valley", en: "Silicon Valley" },
      place: { fr: "Baie de San Francisco", en: "San Francisco Bay Area" },
      coords: "37.3875° N, 122.0575° W",
      done: false,
      summary: {
        fr: "Traverser le décor de The Social Network et prendre le pouls de ceux qui construisent le web.",
        en: "Walk through the backdrop of The Social Network and feel the energy of the builder scene.",
      },
      hint: {
        fr: "Survole le pont pour capter les arcs de signal.",
        en: "Hover the bridge to catch live signal arcs.",
      },
    },
  ] satisfies DreamEntry[],

  culture: [
    {
      id: "music",
      label: { fr: "Musique", en: "Music" },
      question: {
        fr: "Quelle musique j'écoute ?",
        en: "What music do I listen to?",
      },
      subNote: {
        fr: "En codant tard le soir ou dans les transports.",
        en: "Late-night coding sessions or on the move.",
      },
      items: [
        {
          asciiId: "don-toliver",
          title: "Don Toliver",
          meta: { fr: "Basses et atmosphère nocturne", en: "Late-night atmospheric sound" },
          note: {
            fr: "Les synthés larges et les basses lourdes quand le code s'étire après minuit.",
            en: "Wide synths and heavy low-end when a build stretches past midnight.",
          },
        },
        {
          asciiId: "lil-tecca",
          title: "Lil Tecca",
          meta: { fr: "Mélodies sèches et énergie", en: "Crisp melodies and bounce" },
          note: {
            fr: "Des refrains nets et un tempo sec pour garder le rythme sans réfléchir.",
            en: "Clean hooks and a punchy bounce to keep momentum moving.",
          },
        },
        {
          asciiId: "quadeca",
          title: "Quadeca",
          meta: { fr: "Production ambitieuse", en: "Ambitious production" },
          note: {
            fr: "Des arrangements qui empilent textures, cassures et détails à chaque écoute.",
            en: "Layered arrangements that reward replaying for every hidden detail.",
          },
        },
      ],
    },
    {
      id: "games",
      label: { fr: "Jeux", en: "Games" },
      question: {
        fr: "À quoi je joue ?",
        en: "What do I play?",
      },
      subNote: {
        fr: "Entre deux builds et les nuits trop longues.",
        en: "Between builds and late nights.",
      },
      items: [
        {
          asciiId: "destiny-2",
          title: "Destiny 2",
          meta: { fr: "Lore, raids et orbite", en: "Lore, raids and orbit" },
          note: {
            fr: "Direction artistique sci-fi, mécaniques de raids et ambiance en orbite.",
            en: "Sci-fi art direction, raid coordination, and quiet moments in orbit.",
          },
        },
        {
          asciiId: "nfs-heat",
          title: "Need for Speed Heat",
          meta: { fr: "Vitesse nocturne à Palm City", en: "Night runs across Palm City" },
          note: {
            fr: "L'asphalte trempé, la néon-vitesse de nuit et les échappements qui claquent.",
            en: "Wet asphalt, midnight speed runs, and loud exhaust notes.",
          },
        },
        {
          asciiId: "warframe",
          title: "Warframe",
          meta: { fr: "Mouvement et buildcrafting", en: "Movement and buildcrafting" },
          note: {
            fr: "Une nervosité de déplacement imbattable et des heures passées à optimiser.",
            en: "Unmatched movement speed and endless hours dialing in builds.",
          },
        },
      ],
    },
    {
      id: "cinema",
      label: { fr: "Films", en: "Cinema" },
      question: {
        fr: "Mes films cultes ?",
        en: "Movies I keep rewatching?",
      },
      subNote: {
        fr: "Rythme, mécanique et obsession du détail.",
        en: "Tempo, machines, and builder obsession.",
      },
      items: [
        {
          asciiId: "cars",
          title: "Cars",
          meta: { fr: "Classique fondateur", en: "Foundational classic" },
          note: {
            fr: "Probablement la vraie raison pour laquelle je regarde des profils de voitures depuis gamin.",
            en: "Probably the real origin story behind staring at car silhouettes my whole life.",
          },
        },
        {
          asciiId: "baby-driver",
          title: "Baby Driver",
          meta: { fr: "Montage, tempo et conduite", en: "Editing, tempo and driving" },
          note: {
            fr: "Chaque coupe, chaque vitesses passée et chaque coup de frein calés sur le beat.",
            en: "Every cut, shift, and tire screech locked squarely to the soundtrack.",
          },
        },
        {
          asciiId: "social-network",
          title: "The Social Network",
          meta: { fr: "Écriture et obsession du build", en: "Dialogue and builder focus" },
          note: {
            fr: "La bande-son tendue, les dialogues au rasoir et l'envie de construire quelque chose qui marque.",
            en: "Tense score, razor dialogue, and the itch to ship something unforgettable.",
          },
        },
      ],
    },
  ] satisfies CultureGroup[],

  links: {
    email: "ya.hamadouche@gmail.com",
    portfolioUrl: "https://yacine-hamadouche.me",
    confirmed: [
      { id: "github", label: "GitHub", handle: "@yacine20005", url: "https://github.com/yacine20005" },
      { id: "linkedin", label: "LinkedIn", handle: "/in/yacine-hamadouche", url: "https://linkedin.com/in/yacine-hamadouche" },
    ] satisfies SocialLinkEntry[],
    // Slots optionnels prêts pour plus tard — laisse `url: null` tant qu'ils ne sont pas confirmés.
    optionalSocials: [
      { id: "instagram", label: "Instagram", handle: null, url: null },
      { id: "x", label: "X / Twitter", handle: null, url: null },
      { id: "tiktok", label: "TikTok", handle: null, url: null },
      { id: "spotify", label: "Spotify", handle: null, url: null },
    ] satisfies SocialLinkEntry[],
  },
} as const
