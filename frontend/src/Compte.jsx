import { useState } from 'react';
import './Compte.css';

export default function Compte({ API_URL, clientConnecte, setClientConnecte, setPageActive }) {
  const [modeInscription, setModeInscription] = useState(false);
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [telephone, setTelephone] = useState('');
  const [ville, setVille] = useState('');
  const [adresse, setAdresse] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState('');
  const [chargement, setChargement] = useState(false);

  const gererSoumission = async (e) => {
    e.preventDefault();
    setErreur('');
    setChargement(true);

    const endpoint = modeInscription ? '/api/inscription' : '/api/connexion';
    const payload = modeInscription
      ? { nom, email, telephone, ville, adresse, mot_de_passe: motDePasse }
      : { email, mot_de_passe: motDePasse };

    try {
      const r = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await r.json();
      setChargement(false);

      if (!r.ok) {
        setErreur(data.error || "Une erreur est survenue.");
      } else {
        setClientConnecte(data.client);
        localStorage.setItem('client_aurelia', JSON.stringify(data.client));
        if (setPageActive) setPageActive('boutique');
      }
    } catch {
      setChargement(false);
      setErreur("Impossible de contacter le serveur. Réessayez dans quelques secondes.");
    }
  };

  const seDeconnecter = () => {
    setClientConnecte(null);
    localStorage.removeItem('client_aurelia');
  };

  if (clientConnecte) {
    return (
      <div className="compte-container">
        <h2 className="titre-page">Mon Espace Membre ✨</h2>
        <p className="compte-sous-titre">
          Bienvenue dans votre espace privilégié Aurelia.
        </p>

        <div className="profil-infos">
          <div className="profil-ligne">
            <span className="profil-label">Nom</span>
            <span>{clientConnecte.nom}</span>
          </div>
          <div className="profil-ligne">
            <span className="profil-label">Email</span>
            <span>{clientConnecte.email}</span>
          </div>
          <div className="profil-ligne">
            <span className="profil-label">Téléphone</span>
            <span>{clientConnecte.telephone}</span>
          </div>
          {clientConnecte.ville && (
            <div className="profil-ligne">
              <span className="profil-label">Ville</span>
              <span>{clientConnecte.ville}</span>
            </div>
          )}
          {clientConnecte.adresse && (
            <div className="profil-ligne">
              <span className="profil-label">Adresse</span>
              <span>{clientConnecte.adresse}</span>
            </div>
          )}
        </div>

        <div className="profil-actions">
          <button
            type="button"
            className="btn-valider"
            onClick={() => setPageActive('boutique')}
          >
            Continuer mes achats
          </button>
          <button
            type="button"
            className="btn-deconnexion"
            onClick={seDeconnecter}
          >
            Déconnexion
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="compte-container">
      <h2 className="titre-page">Espace Membre</h2>
      <p className="compte-sous-titre">
        {modeInscription
          ? 'Créez votre compte membre pour commander et suivre vos achats Aurelia.'
          : 'Connectez-vous à votre compte membre pour finaliser votre commande.'}
      </p>

      <div className="compte-onglets">
        <button
          type="button"
          className={`compte-onglet-btn ${!modeInscription ? 'actif' : ''}`}
          onClick={() => { setModeInscription(false); setErreur(''); }}
        >
          Connexion
        </button>
        <button
          type="button"
          className={`compte-onglet-btn ${modeInscription ? 'actif' : ''}`}
          onClick={() => { setModeInscription(true); setErreur(''); }}
        >
          Inscription
        </button>
      </div>

      <form onSubmit={gererSoumission} className="compte-form">
        {modeInscription && (
          <>
            <label>Nom complet *</label>
            <input type="text" required placeholder="Votre nom et prénom" value={nom} onChange={(e) => setNom(e.target.value)} />

            <label>Téléphone *</label>
            <input type="tel" required placeholder="06 XX XX XX XX" value={telephone} onChange={(e) => setTelephone(e.target.value)} />

            <label>Ville</label>
            <input type="text" placeholder="Ex : Casablanca, Rabat, Marrakech..." value={ville} onChange={(e) => setVille(e.target.value)} />

            <label>Adresse de livraison</label>
            <input type="text" placeholder="Quartier, rue, numéro..." value={adresse} onChange={(e) => setAdresse(e.target.value)} />
          </>
        )}

        <label>Email *</label>
        <input type="email" required placeholder="exemple@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />

        <label>Mot de passe *</label>
        <input
          type="password"
          required
          minLength={6}
          placeholder="6 caractères minimum"
          value={motDePasse}
          onChange={(e) => setMotDePasse(e.target.value)}
        />

        {erreur && <div className="compte-erreur">⚠️ {erreur}</div>}

        <button type="submit" className="btn-valider compte-submit" disabled={chargement}>
          {chargement
            ? 'Veuillez patienter...'
            : modeInscription ? 'Créer mon compte' : 'Se connecter'}
        </button>
      </form>

      <div className="compte-switch-zone">
        {modeInscription ? 'Vous avez déjà un compte ? ' : 'Nouveau chez Aurelia ? '}
        <button
          type="button"
          className="compte-switch-btn"
          onClick={() => { setModeInscription(!modeInscription); setErreur(''); }}
        >
          {modeInscription ? 'Se connecter' : 'Inscrivez-vous ici'}
        </button>
      </div>
    </div>
  );
}
