import { useState, useEffect, useRef } from 'react';
import './App.css';
import Navbar from './Navbar';
import Accueil from './Accueil';
import Admin from './Admin';
import Contact from './Contact';
import Suivi from './Suivi';
import Compte from './Compte';

function CarteProduit({ p, ajouterAuPanier }) {
  const medias = p.image_url ? p.image_url.split(',').map((u) => u.trim()).filter(Boolean) : ['/images/AURELIA1.png'];
  const [indexActif, setIndexActif] = useState(0);
  const mediaCourant = medias[indexActif] || medias[0];

  return (
    <div className="carte-produit">
      {mediaCourant.toLowerCase().endsWith('.mp4') ? (
        <video src={mediaCourant} autoPlay loop muted playsInline />
      ) : (
        <img src={mediaCourant} alt={p.nom} />
      )}
      {medias.length > 1 && (
        <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', justifyContent: 'center' }}>
          {medias.map((_, idx) => (
            <button key={idx} type="button" onClick={() => setIndexActif(idx)} style={{ width: '30px', height: '30px', borderRadius: '50%', border: indexActif === idx ? '2px solid #b8892c' : '1px solid rgba(184, 137, 44, 0.4)', background: indexActif === idx ? '#1c1915' : '#fffdf9', color: indexActif === idx ? '#f3d98b' : '#1c1915', fontWeight: 'bold', fontSize: '0.8rem', cursor: 'pointer' }}>
              {idx + 1}
            </button>
          ))}
        </div>
      )}
      <h3>{p.nom}</h3>
      <p>{(p.description || '').replace(/^\[(Montres|Bijoux|Sacs|Accessoires)\]\s*/i, '')}</p>
      <div className="prix">{Number(p.prix).toFixed(2)} €</div>
      <button className="btn-ajouter" onClick={() => ajouterAuPanier({ ...p, prix: Number(p.prix) })}>Ajouter au panier</button>
    </div>
  );
}

export default function App() {
  const [produits, setProduits] = useState([]);
  const [panier, setPanier] = useState(() => { try { const p = JSON.parse(localStorage.getItem('panier_aurelia')); return Array.isArray(p) ? p : []; } catch { return []; } });
  const [clientConnecte, setClientConnecte] = useState(() => { try { return JSON.parse(localStorage.getItem('client_aurelia')) || null; } catch { return null; } });
  const [voirPanier, setVoirPanier] = useState(false);
  const panierRef = useRef(null);
  const [envoiEnCours, setEnvoiEnCours] = useState(false);
  const [modeAdmin, setModeAdmin] = useState(window.location.pathname === '/admin');
  const [estConnecteAdmin, setEstConnecteAdmin] = useState(false);
  const [motDePasseSaisi, setMotDePasseSaisi] = useState('');
  const [commandesAdmin, setCommandesAdmin] = useState([]);
  const [pageActive, setPageActive] = useState('accueil');
  const [categorieActive, setCategorieActive] = useState('Tout');
  const [nouveauNom, setNouveauNom] = useState('');
  const [nouveauPrix, setNouveauPrix] = useState('');
  const [nouvelleDesc, setNouvelleDesc] = useState('');
  const [nouvelleImg, setNouvelleImg] = useState('');
  const [etapeCommande, setEtapeCommande] = useState(false);
  const [nom, setNom] = useState('');
  const [telephone, setTelephone] = useState('');
  const [ville, setVille] = useState('');
  const [adresse, setAdresse] = useState('');
  const [modePaiement, setModePaiement] = useState('Paiement à la livraison');
  const API_URL = "https://ma-boutique-api-bae2" + ".onrender.com";
    useEffect(() => {
    setNom(clientConnecte?.nom || '');
    setTelephone(clientConnecte?.telephone || '');
    setVille(clientConnecte?.ville || '');
    setAdresse(clientConnecte?.adresse || '');
  }, [clientConnecte]);

  useEffect(() => { localStorage.setItem('panier_aurelia', JSON.stringify(panier)); }, [panier]);

  useEffect(() => {
    const fermer = (e) => { if (voirPanier && panierRef.current && !panierRef.current.contains(e.target) && !e.target.closest('.panier-status')) setVoirPanier(false); };
    document.addEventListener('mousedown', fermer);
    return () => document.removeEventListener('mousedown', fermer);
  }, [voirPanier]);

  const chargerProduits = () => {
    fetch(`${API_URL}/api/produits`).then(async (r) => { const d = await r.json(); setProduits(r.ok && Array.isArray(d) ? d : []); }).catch(() => setProduits([]));
  };

  const chargerCommandesAdmin = (mdp = motDePasseSaisi) => {
    fetch(`${API_URL}/api/commandes`, { headers: { 'X-Admin-Password': mdp } })
      .then(async (r) => { const d = await r.json(); if (r.ok && Array.isArray(d)) { setCommandesAdmin(d); setEstConnecteAdmin(true); } else setCommandesAdmin([]); })
      .catch(() => setCommandesAdmin([]));
  };

  const verifierConnexionAdmin = async (e) => {
    e.preventDefault();
    try {
      const r = await fetch(`${API_URL}/api/commandes`, { headers: { 'X-Admin-Password': motDePasseSaisi } });
      if (r.ok) { const d = await r.json(); setCommandesAdmin(Array.isArray(d) ? d : []); setEstConnecteAdmin(true); }
      else alert("❌ Mot de passe incorrect !");
    } catch { alert("⚠️ Le serveur démarre, réessayez dans quelques secondes."); }
  };

  useEffect(() => { chargerProduits(); }, []);

  const ajouterAuPanier = (produit) => setPanier([...panier, produit]);
  const retirerDuPanier = (index) => setPanier(panier.filter((_, i) => i !== index));

  const produitsFiltres = produits.filter((p) => {
    if (categorieActive === 'Tout') return true;
    const desc = (p.description || '').toLowerCase();
    const texte = `${p.nom} ${desc}`.toLowerCase();
    if (desc.startsWith('[montres]')) return categorieActive === 'Montres';
    if (desc.startsWith('[bijoux]')) return categorieActive === 'Bijoux';
    if (desc.startsWith('[accessoires]') || desc.startsWith('[sacs]')) return categorieActive === 'Accessoires';
    if (categorieActive === 'Montres') return texte.includes('montre');
    if (categorieActive === 'Bijoux') return /bague|collier|bracelet|boucle|vancleef|cartier|parure/.test(texte);
    if (categorieActive === 'Accessoires') return /ceinture|accessoire|lunette|sac|pyramid|pochette/.test(texte);
    return true;
  });

  const totalPanier = panier.reduce((acc, item) => acc + Number(item.prix || 0), 0).toFixed(2);

  const gererAjoutProduit = (e) => {
    e.preventDefault();
    fetch(`${API_URL}/api/produits`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Password': motDePasseSaisi },
      body: JSON.stringify({ nom: nouveauNom, prix: nouveauPrix, description: nouvelleDesc, image_url: nouvelleImg })
    }).then(async (r) => {
      const d = await r.json();
      if (!r.ok) alert("⚠️ " + (d.error || "Erreur"));
      else { alert("🚀 Article ajouté !"); setNouveauNom(''); setNouveauPrix(''); setNouvelleDesc(''); setNouvelleImg(''); chargerProduits(); }
    }).catch(() => alert("⚠️ Erreur réseau."));
  };

  const gererSuppressionProduit = (id) => {
    if (window.confirm("Supprimer cet article ?")) {
      fetch(`${API_URL}/api/produits/${id}`, { method: 'DELETE', headers: { 'X-Admin-Password': motDePasseSaisi } }).then(chargerProduits).catch(() => alert("⚠️ Erreur réseau."));
    }
  };

  const envoyerCommande = (e) => {
    e.preventDefault();
    if (!clientConnecte) { setVoirPanier(false); setPageActive('compte'); return; }
    if (envoiEnCours) return;
    setEnvoiEnCours(true);
    fetch(`${API_URL}/api/commandes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nom_client: nom, telephone: telephone.replace(/\s+/g, ''), ville, adresse, mode_paiement: modePaiement, total: totalPanier, articles: panier.map(i => ({ id: i.id, nom: i.nom, prix: i.prix })) })
    }).then(async (r) => {
      const d = await r.json();
      setEnvoiEnCours(false);
      if (r.ok && d.message === "Succès") { alert(`🎉 Commande #${d.commande_id} enregistrée avec succès !`); setPanier([]); setEtapeCommande(false); setVoirPanier(false); }
      else alert("⚠️ " + (d.error || "Erreur lors de la validation."));
    }).catch(() => { setEnvoiEnCours(false); alert("⚠️ Serveur indisponible, réessayez."); });
  };
  return (
    <div className="app-container">
      <Navbar modeAdmin={modeAdmin} setModeAdmin={setModeAdmin} pageActive={pageActive} setPageActive={setPageActive} setCategorieActive={setCategorieActive} panierCount={panier.length} totalPanier={totalPanier} voirPanier={voirPanier} setVoirPanier={setVoirPanier} clientConnecte={clientConnecte} />

      {!modeAdmin && voirPanier && (
        <div className="panier-modal" ref={panierRef}>
          <h3>Votre Panier ({panier.length})</h3>
          {panier.length === 0 ? (
            <p style={{ textAlign: 'center', color: 'var(--texte-secondaire)', padding: '20px 0' }}>Votre panier est vide.</p>
          ) : !etapeCommande ? (
            <>
              <ul className="liste-panier">
                {panier.map((item, idx) => (
                  <li key={idx} className="item-panier">
                    <span>{item.nom}</span>
                    <div>
                      <strong>{Number(item.prix).toFixed(2)} €</strong>
                      <button type="button" onClick={() => retirerDuPanier(idx)} style={{ marginLeft: '10px', background: 'none', border: 'none', color: '#c0392b', fontWeight: 'bold', cursor: 'pointer' }}>✕</button>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="total-section"><span>Total :</span><strong>{totalPanier} €</strong></div>
              {!clientConnecte ? (
                <div style={{ textAlign: 'center' }}>
                  <p style={{ fontSize: '0.88rem', color: 'var(--texte-secondaire)', marginBottom: '12px' }}>🔒 Connectez-vous pour valider votre commande.</p>
                  <button type="button" className="btn-valider" style={{ width: '100%' }} onClick={() => { setVoirPanier(false); setPageActive('compte'); }}>Se connecter / Créer un compte</button>
                </div>
              ) : (
                <div className="actions-panier"><button type="button" className="btn-valider" onClick={() => setEtapeCommande(true)}>Commander</button></div>
              )}
            </>
          ) : (
            <form onSubmit={envoyerCommande} className="form-livraison" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <p style={{ fontSize: '0.85rem', color: 'var(--bleu-profond)', fontWeight: '600' }}>👤 Membre : {clientConnecte?.nom}</p>
              <label>Nom complet :</label><input type="text" required value={nom} onChange={(e) => setNom(e.target.value)} />
              <label>Téléphone :</label><input type="tel" required value={telephone} onChange={(e) => setTelephone(e.target.value)} />
              <label>Ville :</label><input type="text" required value={ville} onChange={(e) => setVille(e.target.value)} />
              <label>Adresse de livraison :</label><input type="text" required value={adresse} onChange={(e) => setAdresse(e.target.value)} />
              <label>Mode de paiement :</label>
              <select value={modePaiement} onChange={(e) => setModePaiement(e.target.value)} style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--bordure-bleue)' }}>
                <option value="Paiement à la livraison">Paiement à la livraison</option>
              </select>
              <div className="actions-panier" style={{ marginTop: '10px' }}>
                <button type="button" onClick={() => setEtapeCommande(false)} style={{ padding: '10px 14px', borderRadius: '10px', border: '1px solid var(--bordure-bleue)', background: '#fff', cursor: 'pointer' }}>Retour</button>
                <button type="submit" className="btn-valider" disabled={envoiEnCours}>{envoiEnCours ? 'Envoi...' : `Confirmer (${totalPanier} €)`}</button>
              </div>
            </form>
          )}
        </div>
      )}

      {modeAdmin ? (
        <main className="contenu">
          <Admin estConnecteAdmin={estConnecteAdmin} verifierConnexionAdmin={verifierConnexionAdmin} motDePasseSaisi={motDePasseSaisi} setMotDePasseSaisi={setMotDePasseSaisi} gererAjoutProduit={gererAjoutProduit} nouveauNom={nouveauNom} setNouveauNom={setNouveauNom} nouveauPrix={nouveauPrix} setNouveauPrix={setNouveauPrix} nouvelleImg={nouvelleImg} setNouvelleImg={setNouvelleImg} nouvelleDesc={nouvelleDesc} setNouvelleDesc={setNouvelleDesc} produits={produits} gererSuppressionProduit={gererSuppressionProduit} commandesAdmin={commandesAdmin} chargerCommandesAdmin={chargerCommandesAdmin} API_URL={API_URL} />
        </main>
      ) : pageActive === 'accueil' ? (
        <Accueil />
      ) : pageActive === 'compte' ? (
        <main className="contenu"><Compte API_URL={API_URL} clientConnecte={clientConnecte} setClientConnecte={setClientConnecte} setPageActive={setPageActive} /></main>
      ) : pageActive === 'suivi' ? (
        <main className="contenu"><Suivi API_URL={API_URL} /></main>
      ) : pageActive === 'contact' ? (
        <main className="contenu"><Contact API_URL={API_URL} /></main>
      ) : (
        <main className="contenu">
          <h2 className="titre-page">{categorieActive === 'Tout' ? 'Notre Collection' : categorieActive}</h2>
          <div className="grille-produits">{produitsFiltres.map((p) => <CarteProduit key={p.id} p={p} ajouterAuPanier={ajouterAuPanier} />)}</div>
        </main>
      )}
    </div>
  );
}

