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
      <div style={{ maxWidth: '340px', margin: '50px auto', background: '#fffdf9', border: '1px solid var(--bordure-bleue)', borderRadius: '16px', padding: '24px', boxShadow: 'var(--ombre-carte)', textAlign: 'center' }}>
        <h3 style={{ marginBottom: '14px', color: 'var(--bleu-profond)', fontSize: '1.15rem' }}>
          🔒 Accès Administrateur
        </h3>
        <form onSubmit={verifierConnexionAdmin} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
          <input
            type="password"
            placeholder="Mot de passe..."
            required
            value={motDePasseSaisi}
            onChange={(e) => setMotDePasseSaisi(e.target.value)}
            style={{ width: '260px', padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--bordure-bleue)' }}
          />
          <button type="submit" className="btn-valider" style={{ width: '260px', padding: '9px' }}>
            Déverrouiller
          </button>
        </form>
      </div>
    );
  }
    return (
    <div style={{ maxWidth: '900px', margin: '0 auto', width: '100%' }}>
      <div className="compte-onglets" style={{ maxWidth: '360px', margin: '0 auto 22px' }}>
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
        <div style={{ maxWidth: '340px', margin: '0 auto', background: '#fffdf9', border: '1px solid var(--bordure-bleue)', borderRadius: '16px', padding: '20px', boxShadow: 'var(--ombre-carte)' }}>
          <h3 style={{ textAlign: 'center', marginBottom: '14px', color: 'var(--bleu-profond)', fontSize: '1.1rem' }}>
            + Ajouter un produit
          </h3>

          <form onSubmit={gererAjoutProduit} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: '260px' }}>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', marginBottom: '3px' }}>Nom</label>
              <input type="text" required value={nouveauNom} onChange={(e) => setNouveauNom(e.target.value)} style={{ width: '260px', padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--bordure-bleue)' }} />
            </div>

            <div style={{ width: '260px' }}>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', marginBottom: '3px' }}>Catégorie</label>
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
                style={{ width: '260px', padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--bordure-bleue)', background: '#fffdf9' }}
              >
                <option value="">-- Choisir une catégorie --</option>
                <option value="[Montres]">⌚ Montres</option>
                <option value="[Bijoux]">✨ Bijoux</option>
                <option value="[Accessoires]">👜 Accessoires</option>
              </select>
            </div>

            <div style={{ width: '260px' }}>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', marginBottom: '3px' }}>Prix (€)</label>
              <input type="number" step="0.01" required value={nouveauPrix} onChange={(e) => setNouveauPrix(e.target.value)} style={{ width: '260px', padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--bordure-bleue)' }} />
            </div>

            <div style={{ width: '260px' }}>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', marginBottom: '3px' }}>Image ou Vidéo (.mp4)</label>
              <input type="text" value={nouvelleImg} onChange={(e) => setNouvelleImg(e.target.value)} style={{ width: '260px', padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--bordure-bleue)' }} />
            </div>

            <div style={{ width: '260px' }}>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', marginBottom: '3px' }}>Description</label>
              <textarea
                value={nouvelleDesc}
                onChange={(e) => setNouvelleDesc(e.target.value)}
                style={{ width: '260px', padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--bordure-bleue)', minHeight: '55px' }}
              />
            </div>

            <button type="submit" className="btn-valider" style={{ width: '260px', marginTop: '8px', padding: '9px' }}>
              Mettre en vente
            </button>
          </form>

          <hr style={{ margin: '20px 0', border: 0, borderTop: '1px solid var(--bordure-bleue)' }} />
          <h3 style={{ marginBottom: '10px', color: 'var(--bleu-profond)', fontSize: '1rem' }}>
            🗑️ Articles en vitrine
          </h3>
          <ul className="liste-panier" style={{ maxHeight: '240px', overflowY: 'auto' }}>
            {produits.map((p) => (
              <li key={p.id} className="item-panier" style={{ alignItems: 'center', fontSize: '0.84rem' }}>
                <span>{p.nom} ({Number(p.prix).toFixed(2)} €)</span>
                <button
                  type="button"
                  onClick={() => gererSuppressionProduit(p.id)}
                  style={{ backgroundColor: '#d9534f', color: '#fff', border: 'none', borderRadius: '6px', padding: '4px 8px', fontSize: '0.76rem', cursor: 'pointer' }}
                >
                  Supprimer
                </button>
              </li>
            ))}
          </ul>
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
    </div>
  );
}

