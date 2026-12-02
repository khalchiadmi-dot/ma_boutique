import { useState, useEffect, useRef } from 'react';
import './App.css';
import Navbar from './Navbar';
import Accueil from './Accueil';
import Admin from './Admin';
import Contact from './Contact';
import Suivi from './Suivi';

function CarteProduit({ p, ajouterAuPanier }) {
  const medias = p.image_url
    ? p.image_url.split(',').map((u) => u.trim()).filter(Boolean)
    : ['/images/AURELIA1.png'];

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
            <button
              key={idx}
              type="button"
              onClick={() => setIndexActif(idx)}
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '50%',
                border: indexActif === idx ? '2px solid #b8892c' : '1px solid rgba(184, 137, 44, 0.4)',
                background: indexActif === idx ? '#1c1915' : '#fffdf9',
                color: indexActif === idx ? '#f3d98b' : '#1c1915',
                fontWeight: 'bold',
                fontSize: '0.8rem',
                cursor: 'pointer'
              }}
            >
              {idx + 1}
            </button>
          ))}
        </div>
      )}

      <h3>{p.nom}</h3>
      <p>{(p.description || '').replace(/^\[(Montres|Bijoux|Sacs|Accessoires)\]\s*/i, '')}</p>
      <div className="prix">{Number(p.prix).toFixed(2)} €</div>
      <button className="btn-ajouter" onClick={() => ajouterAuPanier({ ...p, prix: Number(p.prix) })}>
        Ajouter au panier
      </button>
    </div>
  );
}

export default function App() {
  const [produits, setProduits] = useState([]);
  const [panier, setPanier] = useState(() => {
    try {
      const sauvegarde = localStorage.getItem('panier_aurelia');
      const parsed = sauvegarde ? JSON.parse(sauvegarde) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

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
    localStorage.setItem('panier_aurelia', JSON.stringify(panier));
  }, [panier]);

  useEffect(() => {
    const fermerPanierExterieur = (e) => {
      if (voirPanier && panierRef.current && !panierRef.current.contains(e.target) && !e.target.closest('.panier-status')) {
        setVoirPanier(false);
      }
    };
    document.addEventListener('mousedown', fermerPanierExterieur);
    return () => document.removeEventListener('mousedown', fermerPanierExterieur);
  }, [voirPanier]);

  const chargerProduits = () => {
    fetch(`${API_URL}/api/produits`)
      .then(async (r) => {
        const data = await r.json();
        setProduits(r.ok && Array.isArray(data) ? data : []);
      })
      .catch(() => setProduits([]));
  };

  const chargerCommandesAdmin = (mdp = motDePasseSaisi) => {
    fetch(`${API_URL}/api/commandes`, {
      headers: { 'X-Admin-Password': mdp }
    })
      .then(async (r) => {
        const data = await r.json();
        if (r.ok && Array.isArray(data)) {
          setCommandesAdmin(data);
          setEstConnecteAdmin(true);
        } else {
          setCommandesAdmin([]);
        }
      })
      .catch(() => setCommandesAdmin([]));
  };

  const verifierConnexionAdmin = async (e) => {
    e.preventDefault();
    try {
      const r = await fetch(`${API_URL}/api/commandes`, {
        headers: { 'X-Admin-Password': motDePasseSaisi }
      });
      if (r.ok) {
        const data = await r.json();
        setCommandesAdmin(Array.isArray(data) ? data : []);
        setEstConnecteAdmin(true);
      } else {
        alert("❌ Mot de passe incorrect !");
      }
    } catch {
      alert("⚠️ Le serveur démarre, réessayez dans quelques secondes.");
    }
  };

  useEffect(() => {
    chargerProduits();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const produitsFiltres = produits.filter((p) => {
    if (categorieActive === 'Tout') return true;
    const desc = (p.description || '').toLowerCase();
    const texte = `${p.nom} ${desc}`.toLowerCase();

    if (desc.startsWith('[montres]')) return categorieActive === 'Montres';
    if (desc.startsWith('[bijoux]')) return categorieActive === 'Bijoux';
    if (desc.startsWith('[accessoires]') || desc.startsWith('[sacs]')) return categorieActive === 'Accessoires';

    if (categorieActive === 'Montres') return texte.includes('montre');
    if (categorieActive === 'Bijoux') {
      return (
        texte.includes('bague') || texte.includes('collier') ||
        texte.includes('bracelet') || texte.includes('boucle') ||
        texte.includes('vancleef') || texte.includes('cartier') || texte.includes('parure')
      );
    }
    if (categorieActive === 'Accessoires') {
      return (
        texte.includes('ceinture') || texte.includes('accessoire') ||
        texte.includes('lunette') || texte.includes('sac') ||
        texte.includes('pyramid') || texte.includes('pochette')
      );
    }
    return true;
  });

  const totalPanier = panier.reduce((acc, item) => acc + Number(item.prix || 0), 0).toFixed(2);

  const gererAjoutProduit = (e) => {
    e.preventDefault();
    fetch(`${API_URL}/api/produits`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Password': motDePasseSaisi
      },
      body: JSON.stringify({ nom: nouveauNom, prix: nouveauPrix, description: nouvelleDesc, image_url: nouvelleImg })
    }).then(async (r) => {
      const d = await r.json();
      if (!r.ok) alert("⚠️ " + (d.error || "Erreur"));
      else {
        alert("🚀 Article ajouté !");
        setNouveauNom(''); setNouveauPrix(''); setNouvelleDesc(''); setNouvelleImg('');
        chargerProduits();
      }
    });
  };

  const gererSuppressionProduit = (id) => {
    if (window.confirm("Supprimer cet article ?")) {
      fetch(`${API_URL}/api/produits/${id}`, {
        method: 'DELETE',
        headers: { 'X-Admin-Password': motDePasseSaisi }
      }).then(chargerProduits);
    }
  };

  const envoyerCommande = (e) => {
    e.preventDefault();
    if (envoiEnCours) return;
    setEnvoiEnCours(true);

    fetch(`${API_URL}/api/commandes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nom_client: nom,
        telephone: telephone.replace(/\s+/g, ''),
        ville,
        adresse,
        mode_paiement: modePaiement,
        total: totalPanier,
        articles: panier.map(i => ({ id: i.id, nom: i.nom, prix: i.prix }))
      })
    }).then(async (r) => {
      const d = await r.json();
      setEnvoiEnCours(false);
      if (r.ok && d.message === "Succès") {
        alert(`🎉 Commande #${d.commande_id} enregistrée !\nConservez ce numéro pour le suivi.\nMode de paiement : ${modePaiement}`);
        setPanier([]); setVoirPanier(false); setEtapeCommande(false);
      } else {
        alert("⚠️ Erreur : " + (d.error || "Impossible d'enregistrer la commande."));
      }
    }).catch(() => {
      setEnvoiEnCours(false);
      alert("⚠️ Le serveur met du temps à répondre, veuillez réessayer dans quelques secondes.");
    });
  };

  return (
    <div className={modeAdmin ? "app-container admin-mode" : "app-container"}>
      <Navbar
        modeAdmin={modeAdmin} setModeAdmin={setModeAdmin}
        pageActive={pageActive} setPageActive={setPageActive}
        setCategorieActive={setCategorieActive}
        panierCount={panier.length} totalPanier={totalPanier}
        voirPanier={voirPanier} setVoirPanier={setVoirPanier}
      />

      {!modeAdmin && voirPanier && (
        <div className="panier-modal" ref={panierRef}>
          {!etapeCommande ? (
            <>
              <h3>Votre Panier</h3>
              {panier.length === 0 ? <p>Votre panier est vide.</p> : (
                <>
                  <ul className="liste-panier">
                    {panier.map((i, idx) => (
                      <li key={idx} className="item-panier">
                        <span>{i.nom}</span><strong>{Number(i.prix).toFixed(2)} </strong>
                      </li>
                    ))}
                  </ul>
                  <div className="total-section"><span>Total :</span><strong>{totalPanier} </strong></div>
                  <div className="actions-panier">
                    <button onClick={() => setPanier([])} className="btn-secondaire">Vider</button>
                    <button onClick={() => setEtapeCommande(true)} className="btn-primaire">Commander</button>
                  </div>
                </>
              )}
            </>
          ) : (
            <form onSubmit={envoyerCommande} className="form-livraison">
              <h3>Livraison & Paiement 🌍</h3>
              <label>Nom complet :</label>
              <input type="text" required value={nom} onChange={e => setNom(e.target.value)} />
              <label>Téléphone :</label>
              <input type="tel" required value={telephone} onChange={e => setTelephone(e.target.value)} />
              <label>Ville & Pays :</label>
              <input type="text" required value={ville} onChange={e => setVille(e.target.value)} />
              <label>Adresse complète :</label>
              <textarea required value={adresse} onChange={e => setAdresse(e.target.value)} />

              <label>Mode de paiement :</label>
              <select
                value={modePaiement}
                onChange={e => setModePaiement(e.target.value)}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', marginBottom: '14px', border: '1px solid var(--bordure-bleue)', backgroundColor: '#fffdf9' }}
              >
                <option value="Paiement à la livraison">💵 Paiement à la livraison (Espèces)</option>
                <option value="Virement / Wafacash / Cash Plus">🏦 Virement bancaire / Wafacash / Cash Plus</option>
                <option value="Carte bancaire (Lien sécurisé)">💳 Carte bancaire (Lien envoyé par WhatsApp/Email)</option>
              </select>

              <div className="actions-panier">
                <button type="button" onClick={() => setEtapeCommande(false)} className="btn-secondaire">Retour</button>
                <button type="submit" className="btn-valider" disabled={envoiEnCours}>
                  {envoiEnCours ? "Validation..." : "Confirmer"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {modeAdmin ? (
        <main className="contenu">
          <Admin
            estConnecteAdmin={estConnecteAdmin} verifierConnexionAdmin={verifierConnexionAdmin}
            motDePasseSaisi={motDePasseSaisi} setMotDePasseSaisi={setMotDePasseSaisi}
            gererAjoutProduit={gererAjoutProduit} nouveauNom={nouveauNom} setNouveauNom={setNouveauNom}
            nouveauPrix={nouveauPrix} setNouveauPrix={setNouveauPrix} nouvelleImg={nouvelleImg}
            setNouvelleImg={setNouvelleImg} nouvelleDesc={nouvelleDesc} setNouvelleDesc={setNouvelleDesc}
            produits={produits} gererSuppressionProduit={gererSuppressionProduit}
            commandesAdmin={commandesAdmin} chargerCommandesAdmin={() => chargerCommandesAdmin(motDePasseSaisi)}
            API_URL={API_URL}
          />
        </main>
      ) : pageActive === 'accueil' ? (
        <Accueil />
      ) : pageActive === 'contact' ? (
        <Contact API_URL={API_URL} />
      ) : pageActive === 'suivi' ? (
        <Suivi API_URL={API_URL} />
      ) : (
        <main className="contenu">
          <h2 className="titre-page">Notre Catalogue</h2>

          <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '30px' }}>
            {['Tout', 'Montres', 'Bijoux', 'Accessoires'].map((cat) => (
              <button
                key={cat}
                onClick={() => setCategorieActive(cat)}
                style={{
                  padding: '10px 22px',
                  borderRadius: '999px',
                  border: '1px solid #b8892c',
                  background: categorieActive === cat ? 'linear-gradient(135deg, #1c1915 0%, #332c23 100%)' : '#fffdf9',
                  color: categorieActive === cat ? '#f3d98b' : '#1c1915',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grille-produits">
            {produitsFiltres.map((p) => (
              <CarteProduit
                key={p.id}
                p={p}
                ajouterAuPanier={(item) => setPanier([...panier, item])}
              />
            ))}
          </div>
        </main>
      )}
    </div>
  );
}
