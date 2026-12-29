/*
 * CONFIGURATION DE LA RÔTISSERIE
 * --------------------------------------------------------------
 * Tout ce qui est marqué "À COMPLÉTER" est une valeur provisoire.
 * C'est le seul fichier à modifier pour changer la carte, les prix,
 * le stock, les créneaux ou les règles de commande.
 */
const CONFIG = {
  restaurant: {
    // Repris du site grandjean-lille.fr
    nom: "Grand Jean",
    ville: "Lille",
    adresse: "10 rue du Pont Neuf, 59800 Lille",
    telephone: "09 64 04 07 16",
    email: "h.grandjean.lille@gmail.com",
    siteRestaurant: "https://www.grandjean-lille.fr/",
    horairesDimanche: "10h00 – 18h00",   // horaires du restaurant le dimanche
    accroche: "Le dimanche, Grand Jean fait tourner la broche. Commandez votre poulet rôti à l'avance, passez le chercher chaud à l'heure choisie, sans faire la queue.", // À VALIDER
  },

  // Stock maximum de poulets par dimanche (capacité de la broche).
  // Un demi-poulet compte pour 0,5 poulet.
  stockPoulets: 60,                      // À COMPLÉTER

  // Le nombre de poulets restants n'est affiché au public qu'en dessous
  // de ce seuil ("Plus que 8 poulets !"). Au-dessus, on n'affiche rien :
  // inutile de montrer "59 disponibles" quand ça démarre doucement.
  seuilAffichageStock: 10,

  // Créneaux de retrait du dimanche, et nombre max de commandes par créneau.
  // Proposition : 11h → 14h. Couvre la sortie du marché place du Concert (fermeture 14h).
  creneaux: ["11:00", "11:15", "11:30", "11:45", "12:00", "12:15", "12:30", "12:45", "13:00", "13:15", "13:30", "13:45", "14:00"], // À VALIDER
  commandesMaxParCreneau: 6,             // À COMPLÉTER

  // Heure limite : jour de la semaine (0 = dimanche, 6 = samedi) et heure.
  // Par défaut : samedi 20h00 pour le dimanche qui suit.
  limiteCommande: { jour: 6, heure: 20, minute: 0 }, // À COMPLÉTER

  // Moyens de paiement proposés au client.
  // En ligne : Apple Pay, Google Pay et carte bancaire (via Stripe).
  // Sur place : le client paie au comptoir en venant chercher son poulet.
  paiement: {
    enLigne: true,
    surPlace: true,
    // Limites du paiement sur place, pour éviter les réservations non retirées :
    surPlaceMaxPouletsParCommande: 1,    // au-delà, paiement en ligne obligatoire
    surPlaceMaxCommandesParDimanche: null, // ex. 15 ; null = pas de plafond global
  },

  // Allergènes réglementaires (les 14 allergènes majeurs - règlement INCO).
  allergenes: {
    gluten: "Gluten", crustaces: "Crustacés", oeufs: "Œufs", poissons: "Poissons",
    arachides: "Arachides", soja: "Soja", lait: "Lait", fruits_coque: "Fruits à coque",
    celeri: "Céleri", moutarde: "Moutarde", sesame: "Sésame", sulfites: "Sulfites",
    lupin: "Lupin", mollusques: "Mollusques",
  },

  // La carte. "poulets" = nombre de poulets consommés dans le stock.
  // Prix en euros TTC : à emporter, décembre 2026.
  // Allergènes À VÉRIFIER avec la recette réelle (marinade, matière grasse des légumes…).
  // null = pas encore renseigné : le site affiche « à confirmer ».
  //
  // Choix (facultatif) : tailles, sous forme de boutons sur la carte.
  // - "nom" = texte du bouton, "detail" = précision dans le panier et au comptoir.
  // - "prix" et "poulets" peuvent être redéfinis pour un choix ; sinon ceux du produit s'appliquent.
  //
  // Visuels : "plat" = image détourée (PNG transparent) servie dans l'assiette Grand Jean,
  //   "placement" = [gauche, haut, largeur] dans une assiette de 200 × 200 (100 = centre).
  carte: [
    {
      categorie: "Poulets rôtis à la broche",
      produits: [
        { id: "poulet-entier", nom: "Poulet entier", description: "Fermier Label Rouge. Poids avant cuisson.", prix: 20.0, poulets: 1, allergenes: [],
          choix: [
            { id: "1500", nom: "1,5 kg", detail: "1,5 kg", prix: 20.0 },
            { id: "2000", nom: "2 kg", detail: "2 kg", prix: 26.0 },
          ],
          plat: "img/detoures/entier-detoure.png", placement: [26, 18, 164] },
        { id: "demi-poulet", nom: "Demi-poulet", description: "Fermier Label Rouge. La moitié d'un poulet de 2 kg.", prix: 14.0, poulets: 0.5, allergenes: [],
          plat: "img/detoures/demi-detoure.png", placement: [4, 20, 200] },
      ],
    },
    {
      categorie: "Accompagnements",
      produits: [
        { id: "pdt-jus", nom: "Pommes de terre au jus", description: "Grenailles confites sous la broche, dans le jus du poulet.", prix: 3.0, allergenes: [],
          choix: [
            { id: "petite", nom: "Pour 2", detail: "pour 2", prix: 3.0 },   // barquette de 250 g cuits
            { id: "grande", nom: "Pour 4", detail: "pour 4", prix: 5.0 },   // barquette de 600 g cuits
          ],
          plat: "img/detoures/pdt-detoure.png", placement: [18, 39, 167] },
        { id: "carottes-roties", nom: "Carottes rôties", description: "Rôties avec des herbes.", prix: 3.5, allergenes: null,
          choix: [
            { id: "petite", nom: "Pour 2", detail: "pour 2", prix: 3.5 },   // barquette de 200 g cuits
            { id: "grande", nom: "Pour 4", detail: "pour 4", prix: 5.5 },   // barquette de 500 g cuits
          ],
          plat: "img/detoures/carottes-detoure.png", placement: [-10, 30, 209] },
      ],
    },
  ],
};
