/*
  ============================================================
  TES TEXTES : c'est le seul fichier à modifier.
  ============================================================
  - Garde les guillemets "..." autour des textes.
  - Après un changement, ouvre index.html et augmente le « ?v=3 » de contenu.js (?v=4, ?v=5…),
    sinon son téléphone peut garder l'ancienne version quelques minutes.
*/
window.COEUR = {
  // ----- Le code à taper pour entrer -----
  code: "1704",                                    // des chiffres seulement. "" = pas de code
  codePhrase: "Quatre chiffres pour entrer dans mon cœur.",
  indice: "Indice : ta date",                      // "" pour ne rien afficher
  codeFaux: "Pas tout à fait… essaie encore.",

  // ----- L'accueil -----
  titre: "My heart",
  pour: "pour Qamary",
  invite: "Monte le son, puis pose ton doigt sur mon cœur.",
  attente: "Mon cœur se prépare…",

  // ----- Le film -----
  unite: "battements par minute",
  noms: {
    musaraigne: "Musaraigne", colibri: "Colibri", hamster: "Hamster", lapin: "Lapin", chat: "Chat",
    lui: "Humain", elephant: "Éléphant", baleine: "Baleine bleue"
  },
  prochain: "Prochain battement dans",
  secondes: "secondes",
  lune: "Et puis ma lune est descendue.",        // quand la lumière quitte la lune. "" pour ne rien afficher
  moi: "Mon cœur",

  // ----- La fin -----
  fin: ["Mon cœur", "quand je te vois"],
  aide: "Approche ton doigt de mon cœur.",
  elle: "Qamary",                                  // le nom affiché quand on zoome sur elle
  motsElle: "« je t’aime » la dessinent",         // après le nombre de mots
  description: "La nuit, un homme en verre bleu tient la main d’une femme voilée en robe longue, faite de lumière d’or, sous la pleine lune. Des cœurs s’envolent autour d’eux.",

  // ----- Le son : il a la même horloge que le film. "" = pas de son -----
  son: "sons/coeur.mp3",

  // « Je t'aime », dit par un homme à une femme. Vérifié sur en.wiktionary.org/wiki/I_love_you
  langues: [
    "Je t’aime", "كنبغيك", "أحبكِ", "Hamlaγkem", "I love you", "Te amo", "Ti amo", "Eu te amo", "Te iubesc",
    "T’estimo", "Ich liebe dich", "Ik hou van jou", "Jag älskar dig", "Jeg elsker dig", "Jeg elsker deg",
    "Ég elska þig", "Minä rakastan sinua", "Ma armastan sind", "Szeretlek", "Seni seviyorum",
    "Səni sevirəm", "Я тебя люблю", "Я тебе кохаю", "Обичам те", "Volim te", "Те сакам", "Kocham cię",
    "Miluji tě", "Ľúbim ťa", "Aš tave myliu", "Σ’ αγαπώ", "Të dua", "მიყვარხარ", "ես քեզ սիրում եմ",
    "دوستت دارم", "मैं तुमसे प्यार करता हूँ", "আমি তোমাকে ভালোবাসি", "我愛你", "愛してる", "사랑해", "ผมรักคุณ",
    "Anh yêu em", "Aku cinta kamu", "Mahal kita", "Ninakupenda", "Ngiyakuthanda", "Ek het jou lief",
    "Mi amas vin", "Maite zaitut", "Rydw i’n dy garu di", "Tá grá agam duit", "Da garan"
  ]
};
