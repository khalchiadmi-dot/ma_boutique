import { useState } from 'react';

export default function Admin({
  estConnecteAdmin,
  verifierConnexionAdmin,
  motDePasseSaisi,
  setMotDePasseSaisi,
  gererAjoutProduit,
  nouveauNom,
  setNouveauNom,
  nouveauPrix,
  setNouveauPrix,
  nouvelleImg,
  setNouvelleImg,
  nouvelleDesc,
  setNouvelleDesc,
  produits,
  gererSuppressionProduit,
  commandesAdmin,
  chargerCommandesAdmin,
  API_URL
}) {
  const [ongletAdmin, setOngletAdmin] = useState('commandes');

  const changerStatut = (id, nouveauStatut) => {
    fetch(`${API_URL}/api/commandes/${id}/statut`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Password': motDePasseSaisi
      },
      body: JSON.stringify({ statut: nouveauStatut })
    })
      .then((r) => r.json())
      .then(() => {
        if (chargerCommandesAdmin) chargerCommandesAdmin();
      })
      .catch(console.error);
  };

  const formaterArticles = (articles) => {
    try {
      const liste = typeof articles === 'string' ? JSON.parse(articles) : articles;
      if (!Array.isArray(liste) || liste.length === 0) return null;
      return liste.map((a) => `${a.nom} (${Number(a.prix).toFixed(2)} €)`).join(', ');
    } catch {
      return null;
    }
  };

  if (!estConnecteAdmin) {
    return (
      <div className="compte-conteneur">
        <div className="compte-carte">
          <div className="compte-entete">
            <h2>🔒 Accès Administrateur</h2>
            <p>Entrez votre mot de passe pour gérer la boutique</p>
          </div>
          <form onSubmit={verifierConnexionAdmin} className="compte-formulaire">
            <div className="champ-groupe">
              <label>Mot de passe</label>
              <input
                type="password"
                required
                value={motDePasseSaisi}
                onChange={(e) => setMotDePasseSaisi(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-compte-principal">
              Déverrouiller
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', width: '100%' }}>
      {/* MÊMES ONGLETS QUE L'ESPACE MEMBRE */}
      <div className="compte-onglets" style={{ maxWidth: '440px', margin: '0 auto 24px' }}>
        <button
          type="button"
          className={ongletAdmin === 'commandes' ? 'actif' : ''}
          onClick={() => setOngletAdmin('commandes')}
        >
          📦 Commandes ({commandesAdmin.length})
        </button>
        <button
          type="button"
          className={ongletAdmin === 'produits' ? 'actif' : ''}
          onClick={() => setOngletAdmin('produits')}
        >
          ➕ Produits ({produits.length})
        </button>
      </div>

      {ongletAdmin === 'produits' ? (
        <div className="compte-conteneur" style={{ marginTop: 0 }}>
          <div className="compte-carte">
            <div className="compte-entete">
              <h2>Ajouter un produit</h2>
            </div>

            <form onSubmit={gererAjoutProduit} className="compte-formulaire">
              <div className="champ-groupe">
                <label>Nom</label>
                <input type="text" required value={nouveauNom} onChange={(e) => setNouveauNom(e.target.value)} />
              </div>

              <div className="champ-groupe">
                <label>Catégorie</label>
                <select
                  value={
                    nouvelleDesc.startsWith('[Montres]') ? '[Montres]' :
                    nouvelleDesc.startsWith('[Bijoux]') ? '[Bijoux]' :
                    nouvelleDesc.startsWith('[Accessoires]') ? '[Accessoires]' : ''
                  }
                  onChange={(e) => {
                    const tag = e.target.value;
                    const descSansTag = nouvelleDesc.replace(/^\[(Montres|Bijoux|Sacs|Accessoires)\]\s*/i, '');
                    setNouvelleDesc(tag ? `${tag} ${descSansTag}`.trim() : descSansTag);
                  }}
                  style={{
                    padding: '12px 14px',
                    borderRadius: '12px',
                    border: '1px solid var(--bordure-bleue)',
                    background: '#fffdf9'
                  }}
                >
                  <option value="">-- Choisir une catégorie --</option>
                  <option value="[Montres]">⌚ Montres</option>
                  <option value="[Bijoux]">✨ Bijoux</option>
                  <option value="[Accessoires]">👜 Accessoires</option>
                </select>
              </div>

              <div className="champ-groupe">
                <label>Prix (€)</label>
                <input type="number" step="0.01" required value={nouveauPrix} onChange={(e) => setNouveauPrix(e.target.value)} />
              </div>

              <div className="champ-groupe">
                <label>Image ou Vidéo (.mp4)</label>
                <input type="text" value={nouvelleImg} onChange={(e) => setNouvelleImg(e.target.value)} />
              </div>

              <div className="champ-groupe">
                <label>Description</label>
                <textarea
                  value={nouvelleDesc}
                  onChange={(e) => setNouvelleDesc(e.target.value)}
                  style={{
                    padding: '10px 14px',
                    borderRadius: '12px',
                    border: '1px solid var(--bordure-bleue)',
                    background: '#fffdf9',
                    minHeight: '70px'
                  }}
                />
              </div>

              <button type="submit" className="btn-compte-principal">
                Mettre en vente
              </button>
            </form>

            <hr style={{ margin: '24px 0', border: 0, borderTop: '1px solid var(--bordure-bleue)' }} />
            <h3 style={{ marginBottom: '12px', color: 'var(--bleu-profond)', fontSize: '1.1rem' }}>
              🗑️ Articles en vitrine
            </h3>
            <ul className="liste-panier" style={{ maxHeight: '260px', overflowY: 'auto' }}>
              {produits.map((p) => (
                <li key={p.id} className="item-panier" style={{ alignItems: 'center', fontSize: '0.88rem' }}>
                  <span>{p.nom} ({Number(p.prix).toFixed(2)} €)</span>
                  <button
                    type="button"
                    onClick={() => gererSuppressionProduit(p.id)}
                    style={{
                      backgroundColor: '#d9534f',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '6px',
                      padding: '5px 10px',
                      fontSize: '0.8rem',
                      cursor: 'pointer'
                    }}
                  >
                    Supprimer
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className="admin-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ margin: 0 }}>📦 Commandes reçues ({commandesAdmin.length})</h3>
            <button
              type="button"
              onClick={() => chargerCommandesAdmin()}
              style={{
                background: '#1c1915',
                color: '#f3d98b',
                border: '1px solid #b8892c',
                borderRadius: '8px',
                padding: '6px 12px',
                cursor: 'pointer',
                fontSize: '0.85rem'
              }}
            >
              🔄 Actualiser
            </button>
          </div>

          <div className="table-responsive">
            <table className="table-commandes">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Client</th>
                  <th>Ville &amp; Adresse</th>
                  <th>Articles</th>
                  <th>Total</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {commandesAdmin.map((c) => {
                  const detailArticles = formaterArticles(c.articles);
                  return (
                    <tr key={c.id}>
                      <td>{c.id}</td>
                      <td>{c.nom_client}<br /><small>{c.telephone}</small></td>
                      <td>
                        <strong>{c.ville}</strong>
                        {c.adresse && <><br /><small>{c.adresse}</small></>}
                      </td>
                      <td>
                        <small style={{ color: 'var(--bleu-profond)', fontWeight: '500' }}>
                          {detailArticles || (c.mode_paiement || 'Paiement à la livraison')}
                        </small>
                      </td>
                      <td><strong>{Number(c.total).toFixed(2)} €</strong></td>
                      <td>
                        <select
                          value={c.statut || 'En préparation'}
                          onChange={(e) => changerStatut(c.id, e.target.value)}
                          style={{
                            padding: '6px',
                            borderRadius: '8px',
                            border: '1px solid var(--bordure-bleue)',
                            background: '#ffffff'
                          }}
                        >
                          <option value="En préparation">⏳ En préparation</option>
                          <option value="Expédiée">🚚 Expédiée</option>
                          <option value="Livrée">✅ Livrée</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
