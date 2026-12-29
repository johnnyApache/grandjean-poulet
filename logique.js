/*
 * RÈGLES MÉTIER + STOCKAGE
 * --------------------------------------------------------------
 * Prototype : les commandes sont stockées dans le navigateur (localStorage).
 * En production, ces mêmes fonctions appelleront la base de données
 * (Supabase) et le paiement (Stripe). Les règles, elles, ne changent pas.
 */
const Rotisserie = (() => {
  const CLE = "rotisserie_commandes_v1";

  // ---------- Produits ----------
  const produits = CONFIG.carte.flatMap((c) => c.produits);
  // Un produit à choix a un identifiant "produit:choix" (ex. "carottes-roties:grande").
  // Sans choix précisé, c'est le premier qui s'applique.
  function produit(id) {
    const [base, idChoix] = String(id).split(":");
    const p = produits.find((x) => x.id === base);
    if (!p || !p.choix) return idChoix ? undefined : p;
    const c = idChoix ? p.choix.find((x) => x.id === idChoix) : p.choix[0];
    return c && { ...p, id: `${p.id}:${c.id}`, nom: `${p.nom} (${c.detail})`, prix: c.prix ?? p.prix, poulets: c.poulets ?? p.poulets };
  }

  // ---------- Dates ----------
  // Dimanche concerné : aujourd'hui si on est dimanche, sinon le prochain.
  function dimancheCible(maintenant = new Date()) {
    const d = new Date(maintenant);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + ((7 - d.getDay()) % 7));
    return d;
  }

  function limitePour(dimanche) {
    const { jour, heure, minute } = CONFIG.limiteCommande;
    const ecart = (7 - jour) % 7; // jours entre la limite et le dimanche
    const l = new Date(dimanche);
    l.setDate(l.getDate() - ecart);
    l.setHours(heure, minute, 0, 0);
    return l;
  }

  const cleDate = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  const formatDate = (d) =>
    d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

  const formatLimite = (d) =>
    d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) +
    " à " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }).replace(":", "h");

  const prix = (n) => n.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });

  // ---------- Stockage ----------
  function toutes() {
    try { return JSON.parse(localStorage.getItem(CLE)) || []; } catch { return []; }
  }
  function enregistrer(liste) {
    localStorage.setItem(CLE, JSON.stringify(liste));
  }
  const duDimanche = (dateCle) => toutes().filter((c) => c.dimanche === dateCle && c.statut !== "annulee");

  // ---------- Calculs ----------
  const pouletsDuPanier = (lignes) =>
    lignes.reduce((t, l) => t + (produit(l.id)?.poulets || 0) * l.qte, 0);

  const totalDuPanier = (lignes) =>
    lignes.reduce((t, l) => t + (produit(l.id)?.prix || 0) * l.qte, 0);

  function etat(maintenant = new Date()) {
    const dimanche = dimancheCible(maintenant);
    const limite = limitePour(dimanche);
    const commandes = duDimanche(cleDate(dimanche));
    const pouletsVendus = commandes.reduce((t, c) => t + pouletsDuPanier(c.lignes), 0);
    const restants = Math.max(0, CONFIG.stockPoulets - pouletsVendus);
    const parCreneau = Object.fromEntries(CONFIG.creneaux.map((h) => [h, 0]));
    commandes.forEach((c) => { if (c.creneau in parCreneau) parCreneau[c.creneau]++; });
    const creneaux = CONFIG.creneaux.map((h) => ({
      heure: h,
      places: CONFIG.commandesMaxParCreneau - parCreneau[h],
    }));
    let ouvert = true, raison = "";
    if (maintenant > limite) { ouvert = false; raison = "limite"; }
    else if (restants <= 0) { ouvert = false; raison = "complet"; }
    else if (creneaux.every((c) => c.places <= 0)) { ouvert = false; raison = "creneaux"; }
    return { dimanche, dateCle: cleDate(dimanche), limite, pouletsVendus, restants, creneaux, ouvert, raison };
  }

  // ---------- Paiement sur place ----------
  // Renvoie "" si le paiement sur place est possible pour ce panier,
  // sinon la raison à afficher au client.
  function refusSurPlace(lignes, dateCle = cleDate(dimancheCible())) {
    const p = CONFIG.paiement;
    if (!p.surPlace) return "Le paiement sur place n'est pas proposé.";
    const max = p.surPlaceMaxPouletsParCommande;
    if (max != null && pouletsDuPanier(lignes) > max)
      return `Le paiement sur place est limité à ${String(max).replace(".", ",")} poulet${max > 1 ? "s" : ""} par commande. Au-delà, le paiement en ligne est demandé.`;
    const plafond = p.surPlaceMaxCommandesParDimanche;
    if (plafond != null && duDimanche(dateCle).filter((c) => c.modePaiement === "sur_place").length >= plafond)
      return "Les réservations avec paiement sur place sont complètes pour ce dimanche. Le paiement en ligne reste possible.";
    return "";
  }

  // ---------- Commande ----------
  // Vérifie tout au moment de valider (en prod : côté serveur, dans une transaction).
  // modePaiement : "apple_pay" | "google_pay" | "carte" (payé en ligne) ou "sur_place".
  function creerCommande({ lignes, creneau, client, modePaiement }) {
    const e = etat();
    lignes = lignes.filter((l) => l.qte > 0 && produit(l.id));
    if (!e.ouvert) throw new Error("Les commandes sont fermées pour ce dimanche.");
    if (!lignes.length) throw new Error("Votre panier est vide.");
    if (pouletsDuPanier(lignes) > e.restants)
      throw new Error(`Il ne reste que ${e.restants} poulet(s) disponible(s).`);
    const c = e.creneaux.find((x) => x.heure === creneau);
    if (!c || c.places <= 0) throw new Error("Ce créneau est complet, choisissez-en un autre.");
    // Comme Taster : un nom pour la commande, un e-mail pour le reçu. Le téléphone est facultatif.
    if (!client.nom?.trim() || !client.email?.trim())
      throw new Error("Le nom et l'e-mail sont obligatoires.");
    const surPlace = modePaiement === "sur_place";
    if (surPlace) {
      const refus = refusSurPlace(lignes);
      if (refus) throw new Error(refus);
    }
    if (!surPlace && !CONFIG.paiement.enLigne) throw new Error("Le paiement en ligne n'est pas proposé.");

    const liste = toutes();
    const numero = "R-" + String(liste.filter((x) => x.dimanche === e.dateCle).length + 1).padStart(3, "0");
    const commande = {
      numero,
      dimanche: e.dateCle,
      creneau,
      lignes,
      total: totalDuPanier(lignes),
      poulets: pouletsDuPanier(lignes),
      client,
      paiement: surPlace ? "a_regler" : "paye",
      modePaiement: modePaiement || "carte",
      statut: "a_retirer", // a_retirer → recuperee (ou annulee)
      creeLe: new Date().toISOString(),
    };
    liste.push(commande);
    enregistrer(liste);
    return commande;
  }

  function changerStatut(dateCle, numero, statut) {
    const liste = toutes();
    const c = liste.find((x) => x.dimanche === dateCle && x.numero === numero);
    if (c) {
      c.statut = statut;
      // Une commande "sur place" récupérée au comptoir est forcément encaissée.
      if (statut === "recuperee" && c.paiement === "a_regler") { c.paiement = "encaisse"; }
      if (statut === "a_retirer" && c.paiement === "encaisse") { c.paiement = "a_regler"; }
      c.majLe = new Date().toISOString();
      enregistrer(liste);
    }
  }

  const commandesDu = (dateCle) => toutes().filter((c) => c.dimanche === dateCle);

  function reinitialiser() { localStorage.removeItem(CLE); }

  return {
    produit, produits, etat, creerCommande, refusSurPlace, changerStatut, commandesDu, reinitialiser,
    pouletsDuPanier, totalDuPanier, formatDate, formatLimite, prix, cleDate, dimancheCible,
  };
})();
