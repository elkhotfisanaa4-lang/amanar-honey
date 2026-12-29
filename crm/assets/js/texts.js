/* French words for codes stored in the database. */
(function () {
  "use strict";
  const AMH = window.AMH;
  const ERR = {
    NETWORK: "Connexion impossible. Vérifiez votre réseau, puis réessayez.", SERVER: "Le serveur n’a pas pu répondre. Réessayez dans un instant.",
    SIGNED_OUT: "Votre session est terminée. Connectez-vous de nouveau.", NOT_ALLOWED: "Ce compte n’a pas accès au CRM.", OWNER_ONLY: "Cette action est réservée au propriétaire.",
    BAD_LOGIN: "E-mail ou mot de passe incorrect.", TOO_MANY: "Trop de tentatives. Attendez quelques minutes.", RATE_LIMIT: "Trop de tentatives. Attendez dix minutes.", BAD_CURRENT: "Le mot de passe actuel est incorrect.",
    WEAK_PASSWORD: "Choisissez un mot de passe différent d’au moins 10 caractères.", INVITE_INVALID: "Ce lien n’est plus valable. Demandez un nouveau lien au propriétaire.", BUSY: "Ce lien est en cours d’utilisation. Réessayez dans une minute.",
    INVALID_EMAIL: "Adresse e-mail incorrecte.", EMAIL_TAKEN: "Un compte existe déjà avec cet e-mail.", INVALID_PHONE: "Numéro de téléphone incorrect.", NAME_REQUIRED: "Le nom est obligatoire.",
    CONTACT_REQUIRED: "Nom, ville et adresse sont obligatoires.", PHONE_TAKEN: "Ce numéro appartient déjà à un autre client.", NOTHING_CHANGED: "Aucune modification à enregistrer.",
    INVALID_QUANTITY: "Quantité incorrecte (de 1 à 9999 par format).", INVALID_ORDER: "Commande incomplète.", NO_ITEMS: "Ajoutez au moins un pot.", INSUFFICIENT_STOCK: "Le stock disponible ne suffit pas encore.", NOT_WAITING: "Cette commande n’attend plus de stock.",
    STOCK_BELOW_RESERVED: "Impossible : le stock deviendrait inférieur aux pots déjà réservés.", BAD_QUANTITY: "Quantité incorrecte.", BAD_COUNTS: "Vérifiez le nombre de pots.", NOTHING_TO_CHECK: "Ces pots ont déjà été vérifiés.",
    BAD_LIVO_ID: "Identifiant Livo incorrect (lettres, chiffres, - et _).", ALREADY_LINKED: "Cette commande est déjà liée à Livo.", LIVO_ALREADY_LINKED: "Cet identifiant Livo est déjà lié à une autre commande.", ORDER_NOT_CONFIRMED: "Le stock de cette commande n’est pas encore réservé.",
    LIVO_MISMATCH: "Les informations de Livo ne correspondent pas à cette commande.", LIVO_MISMATCH_OWNER_ONLY: "Les informations de Livo ne correspondent pas. Seul le propriétaire peut confirmer ce lien.", IN_LIVO: "Cette commande est liée à Livo : ses informations ne sont plus modifiables ici.", NOT_LINKED: "Cette commande n’est pas liée à Livo.",
    NOT_ALLOWED_FOR_STATUS: "Action impossible pour cette commande.", REASON_REQUIRED: "Indiquez une raison.", FU_REASON_REQUIRED: "Indiquez le motif de la relance.", NOTE_REQUIRED: "Écrivez une note.", RESOLUTION_REQUIRED: "Indiquez ce qui a été fait.",
    FOLLOWUP_EXISTS: "Une relance est déjà ouverte pour ce numéro.", FOLLOWUP_CLOSED: "Cette relance est terminée.", FOLLOWUP_NOT_FOUND: "Relance introuvable.", DO_NOT_CONTACT: "Cette personne a demandé à ne plus être contactée.", NEXT_DATE_REQUIRED: "Choisissez la date de la prochaine action.", BAD_ASSIGNEE: "Choisissez un membre actif.",
    LAST_OWNER: "Il doit rester au moins un propriétaire actif.", MEMBER_INACTIVE: "Réactivez d’abord ce membre.", BAD_PRICE: "Prix incorrect : des nombres entiers en DH, au moins 1.", LAST_PRODUCT: "Il doit rester au moins un format en vente.", BAD_VALUE: "Valeur hors limites.", KEY_REQUIRED: "Créez d’abord une clé Livo.",
    DEVELOPMENT_ONLY: "Disponible seulement en développement.", NOT_FOUND: "Introuvable.", CUSTOMER_NOT_FOUND: "Client introuvable.", ORDER_NOT_FOUND: "Commande introuvable.", ALREADY_RESOLVED: "Déjà traité.", BAD_PERIOD: "Période incorrecte."
  };
  const SOURCE = { website: "Site web", whatsapp: "WhatsApp", manual: "Manuelle" };
  const STAGE = { to_follow: "À relancer", contacted: "Relancé", interested: "Intéressé", converted: "Commande passée", not_interested: "Pas intéressé", do_not_contact: "Ne plus contacter" };
  const FTYPE = { client: "Ancien client", prospect_price: "A demandé le prix", prospect_interest: "Prospect intéressé" };
  const CHANNEL = { whatsapp: "WhatsApp", call: "Appel", phone: "Appel", sms: "SMS", other: "Autre" };
  const LANG = { darija_ar: "Darija (lettres arabes)", darija_lat: "Darija (lettres latines)", msa: "Arabe", ar: "Arabe", fr: "Français", en: "Anglais" };
  const MOVE = { receipt: "Réception", adjustment: "Correction", reserve: "Réservation", release: "Réservation libérée", handover: "Remis à la livraison", sale: "Vendu", unsale: "Vente annulée", restock: "Retour revendable", write_off: "Retour endommagé" };
  const MSG = { queued: "En attente", sending: "Envoi en cours", sent: "Envoyé", failed: "Échec", unknown: "Statut inconnu", skipped: "Non envoyé", none: "Aucune information" };
  const RESULT = { delivered: "Livrée", cancelled: "Annulée dans Livo", returned: "Retournée" };
  const KIND = { order: "Commandes", customer: "Clients", stock: "Stock", followup: "Relances", livo: "Livo", team: "Équipe", settings: "Paramètres", message: "Messages" };
  const FIELD = { name: "nom", phone: "téléphone", city: "ville", address: "adresse", language: "langue", whatsapp: "WhatsApp", email: "e-mail", website: "site web" };
  const PROBLEM = { insufficient_stock: "stock insuffisant", livo_mismatch: "informations Livo différentes", large_order: "grande commande WhatsApp", order_rejected: "demande WhatsApp incomplète", check_returned_jars: "pots retournés à vérifier", return_after_release: "retour après libération du stock", cancelled_in_livo: "annulation lue dans Livo", return_in_progress: "retour en cours", livo_problem: "problème signalé par Livo", livo_postponed: "livraison reportée", delivery_undone: "livraison annulée dans Livo", waiting_for_jars_back: "pots attendus" };
  const SETTING = { auto_order_max_jars: "Pots maximum par commande WhatsApp automatique", website_max_jars_per_size: "Pots maximum par format sur le site", website_orders_per_10_min: "Commandes du site par connexion en 10 minutes", website_orders_per_day: "Commandes du site par connexion et par jour", livo_read_interval_minutes: "Fréquence de lecture Livo (minutes)", livo_alert_after_minutes: "Alerte si Livo n’est plus lu (minutes)", session_idle_minutes: "Déconnexion après inactivité (minutes)", business_info: "Informations de l’entreprise", default_order_language: "Langue par défaut", connection_whatsapp: "Clé WhatsApp", connection_livo: "Clé Livo", livo_reading: "Lecture Livo", delivered_message_max_delay_hours: "Délai maximum du message de livraison (heures)" };

  const n = (x, one, many) => x + " " + (Math.abs(x) > 1 ? many || one + "s" : one);
  const setName = k => { const m = /^low_stock_at \((.+)\)$/.exec(k || ""); return m ? "Alerte de stock faible " + AMH.ui.size(m[1]) : SETTING[k] || k; };
  const setVal = v => v === true ? "activé" : v === false ? "désactivé" : v === "new_key" ? "nouvelle clé" : v === "revoked" ? "supprimée" : LANG[v] || (v == null ? "—" : typeof v === "object" ? "" : String(v));
  const role = r => r === "owner" ? "Propriétaire" : "Équipe";
  /** One journal line in words. Returns plain text; the caller escapes it. */
  function action(a, d) {
    d = d || {};
    const f = () => (d.fields || []).map(x => FIELD[x] || x).join(", ");
    switch (a) {
      case "order_received": return "Commande enregistrée" + (d.source ? " (" + (SOURCE[d.source] || d.source).toLowerCase() + ")" : "") + (d.total ? " : " + AMH.ui.fmt.dh(d.total) : "");
      case "received_from_whatsapp": return "Commande reçue de WhatsApp";
      case "whatsapp_confirmed": return "Commande confirmée sur WhatsApp";
      case "stock_short": return "Stock insuffisant";
      case "stock_reserved": return "Pots réservés";
      case "status_changed": return ({ confirmed: "Commande confirmée, stock réservé", ready: "Prête pour Livo", submitted: "Présente dans Livo", in_transit: "Prise en charge par la livraison", delivered: "Livraison confirmée par Livo", cancelled: "Commande annulée", returned: "Retour confirmé par Livo" })[d.to] || "Situation mise à jour";
      case "delivery_details_changed": return "Informations de livraison corrigées" + (d.fields ? " : " + f() : "");
      case "note_added": return "Note ajoutée" + (d.text ? " : " + d.text : "");
      case "order_cancelled": return "Commande annulée" + (d.reason ? " : " + d.reason : "");
      case "large_order_handover": return "Grande commande WhatsApp transmise à une personne";
      case "intervention_resolved": return "Point traité : " + (PROBLEM[d.problem] || d.problem || "") + (d.resolution ? " (" + d.resolution + ")" : "");
      case "customer_created": return "Client créé";
      case "customer_details_changed": return "Coordonnées du client corrigées" + (d.fields ? " : " + f() : "");
      case "customer_updated": return "Notes du client modifiées";
      case "followup_created": return "Relance créée" + (d.name ? " : " + d.name : "");
      case "followup_contact": return "Contact noté" + (d.name ? " : " + d.name : "") + (d.to ? " → " + (STAGE[d.to] || d.to) : "");
      case "followup_planned": return "Relance planifiée" + (d.name ? " : " + d.name : "");
      case "followup_converted": return "Relance convertie en commande" + (d.name ? " : " + d.name : "");
      case "livo_linked": return "Commande liée à Livo : " + (d.livo_id || "") + (d.override ? " (différence acceptée : " + d.override + ")" : "");
      case "livo_unlinked": return "Lien Livo retiré : " + (d.livo_id || "") + (d.reason ? " (" + d.reason + ")" : "");
      case "livo_checked": return "Lien Livo vérifié : informations identiques";
      case "livo_mismatch": return "Livo : informations différentes de la commande";
      case "livo_mismatch_accepted": return "Différence avec Livo acceptée" + (d.reason ? " : " + d.reason : "");
      case "livo_status": return "Lecture Livo : " + (d.return_status || d.status || d.to || "nouveau statut");
      case "livo_simulated": return "Simulation Livo (développement) : " + (d.status || "");
      case "return_checked": return "Retour vérifié" + (d.good != null ? " : " + n(d.good, "revendable") + ", " + n(d.damaged || 0, "endommagé") : "");
      case "message_sent": return "Message WhatsApp envoyé"; case "message_failed": return "Échec du message WhatsApp"; case "message_unknown": return "Message WhatsApp : statut inconnu"; case "message_claimed": return "Message WhatsApp pris en charge";
      case "team_invited": return "Invitation créée : " + (d.user || "") + " (" + role(d.role) + ")";
      case "team_joined": return "Compte activé : " + (d.user || ""); case "team_reset_link": return "Lien de nouveau mot de passe créé : " + (d.user || ""); case "team_password_changed": return "Mot de passe renouvelé : " + (d.user || "");
      case "team_invite_revoked": return "Invitation annulée : " + (d.user || ""); case "team_role_changed": return "Rôle modifié : " + (d.user || "") + ", " + role(d.from) + " → " + role(d.to);
      case "team_deactivated": return "Accès désactivé : " + (d.user || ""); case "team_reactivated": return "Accès réactivé : " + (d.user || ""); case "team_signed_in": return "Connexion au CRM";
      case "price_changed": return "Prix modifiés " + AMH.ui.size(d.size) + " : " + [].concat(d.from || []).join(", ") + " → " + [].concat(d.to || []).join(", ") + " DH";
      case "product_changed": return "Produit modifié " + AMH.ui.size(d.size) + " : " + (d.name || "") + (d.active === false ? " (retiré de la vente)" : "");
      case "setting_changed": { const v = setVal(d.to); return setName(d.key) + (d.fields ? " : " + f() : v ? " : " + (d.from != null && typeof d.from !== "object" ? setVal(d.from) + " → " : "") + v : ""); }
    }
    if (/^stock_/.test(a) && MOVE[a.slice(6)]) return MOVE[a.slice(6)] + " : " + (d.quantity > 0 && a === "stock_adjustment" ? "+" : "") + d.quantity + " × " + AMH.ui.size(d.size);
    return a.replace(/_/g, " ");
  }
  const actor = a => ({ system: "Système", mock: "Données de test", n8n: "WhatsApp", livo: "Lecture Livo", "livo (read)": "Lecture Livo", website: "Site web", whatsapp: "WhatsApp" })[a] || (/^migration/.test(a || "") ? "Configuration initiale" : a || "—");
  AMH.txt = { err: e => ERR[e && e.code] || ERR.SERVER, SOURCE, STAGE, FTYPE, CHANNEL, LANG, MOVE, MSG, RESULT, KIND, SETTING, PROBLEM, role, action, actor, n };
})();
