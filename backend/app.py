import os
import json
import html
import urllib.request
from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
import psycopg
from psycopg.rows import dict_row

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*", "allow_headers": ["Content-Type", "X-Admin-Password"]}})

DATABASE_URL = os.environ.get("DATABASE_URL", "")
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

BREVO_API_KEY = os.environ.get("BREVO_API_KEY")
ADMIN_EMAIL = os.environ.get("EMAIL_BOUTIQUE", "khalchiadmi@gmail.com")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "joujou")


def get_db():
    return psycopg.connect(DATABASE_URL, connect_timeout=5, prepare_threshold=None)


def init_db():
    try:
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute("""
                    CREATE TABLE IF NOT EXISTS clients (
                        id SERIAL PRIMARY KEY,
                        nom VARCHAR(150) NOT NULL,
                        email VARCHAR(150) UNIQUE NOT NULL,
                        telephone VARCHAR(30) NOT NULL,
                        ville VARCHAR(100),
                        adresse TEXT,
                        mot_de_passe_hash TEXT NOT NULL,
                        date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    );
                """)
            conn.commit()
    except Exception as e:
        print("Erreur init_db:", e)


if DATABASE_URL:
    init_db()


def verifier_admin():
    return request.headers.get("X-Admin-Password") == ADMIN_PASSWORD


@app.route('/')
def home():
    return jsonify({"status": "API Boutique Aurelia opérationnelle"})


# --- ESPACE MEMBRE (INSCRIPTION & CONNEXION) ---
@app.route('/api/inscription', methods=['POST'])
def inscrire_client():
    try:
        data = request.get_json()
        nom = (data.get('nom') or '').strip()
        email = (data.get('email') or '').strip().lower()
        telephone = (data.get('telephone') or '').replace(' ', '').strip()
        ville = (data.get('ville') or '').strip()
        adresse = (data.get('adresse') or '').strip()
        mot_de_passe = data.get('mot_de_passe') or ''

        if not nom or not email or not telephone or len(mot_de_passe) < 6:
            return jsonify({"error": "Tous les champs obligatoires doivent être remplis (6 caractères min. pour le mot de passe)."}), 400

        mdp_hash = generate_password_hash(mot_de_passe)

        with get_db() as conn:
            with conn.cursor(row_factory=dict_row) as cur:
                cur.execute("SELECT id FROM clients WHERE email = %s;", (email,))
                if cur.fetchone():
                    return jsonify({"error": "Cet email est déjà utilisé par un compte existant."}), 409

                cur.execute(
                    """
                    INSERT INTO clients (nom, email, telephone, ville, adresse, mot_de_passe_hash)
                    VALUES (%s, %s, %s, %s, %s, %s)
                    RETURNING id, nom, email, telephone, ville, adresse;
                    """,
                    (nom, email, telephone, ville, adresse, mdp_hash)
                )
                client = cur.fetchone()
            conn.commit()

        return jsonify({"message": "Compte créé avec succès", "client": client}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/api/connexion', methods=['POST'])
def connecter_client():
    try:
        data = request.get_json()
        email = (data.get('email') or '').strip().lower()
        mot_de_passe = data.get('mot_de_passe') or ''

        with get_db() as conn:
            with conn.cursor(row_factory=dict_row) as cur:
                cur.execute("SELECT * FROM clients WHERE email = %s;", (email,))
                client = cur.fetchone()

        if not client or not check_password_hash(client['mot_de_passe_hash'], mot_de_passe):
            return jsonify({"error": "Email ou mot de passe incorrect."}), 401

        del client['mot_de_passe_hash']
        return jsonify({"message": "Connexion réussie", "client": client}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# --- PRODUITS ---
@app.route('/api/produits', methods=['GET'])
def get_produits():
    try:
        with get_db() as conn:
            with conn.cursor(row_factory=dict_row) as cur:
                cur.execute("SELECT * FROM produits ORDER BY id DESC;")
                produits = cur.fetchall()
        for p in produits:
            p['prix'] = float(p['prix'])
        return jsonify(produits)
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/api/produits', methods=['POST'])
def add_produit():
    if not verifier_admin():
        return jsonify({"error": "Accès non autorisé"}), 401
    try:
        data = request.get_json()
        nom = data.get('nom')
        prix = data.get('prix')
        description = data.get('description', '')
        image_url = data.get('image_url', '')

        if not nom or prix is None:
            return jsonify({"error": "Nom et prix obligatoires"}), 400

        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "INSERT INTO produits (nom, prix, description, image_url) VALUES (%s, %s, %s, %s) RETURNING id;",
                    (nom, float(prix), description, image_url)
                )
                row = cur.fetchone()
                new_id = row[0] if row else None
            conn.commit()
        return jsonify({"message": "Produit ajouté", "id": new_id}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/api/produits/<int:produit_id>', methods=['DELETE'])
def delete_produit(produit_id):
    if not verifier_admin():
        return jsonify({"error": "Accès non autorisé"}), 401
    try:
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM produits WHERE id = %s;", (produit_id,))
            conn.commit()
        return jsonify({"message": "Produit supprimé"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    # --- COMMANDES ---
@app.route('/api/commandes', methods=['GET'])
def get_commandes():
    if not verifier_admin():
        return jsonify({"error": "Accès non autorisé"}), 401
    try:
        with get_db() as conn:
            with conn.cursor(row_factory=dict_row) as cur:
                cur.execute("SELECT * FROM commandes ORDER BY id DESC;")
                commandes = cur.fetchall()
        for c in commandes:
            c['total'] = float(c['total'])
        return jsonify(commandes)
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/api/commandes', methods=['POST'])
def create_commande():
    try:
        data = request.get_json()
        nom_client = (data.get('nom_client') or '').strip()
        telephone = (data.get('telephone') or '').replace(' ', '').strip()
        ville = (data.get('ville') or '').strip()
        adresse = (data.get('adresse') or '').strip()
        mode_paiement = data.get('mode_paiement', 'Paiement à la livraison')
        articles_recus = data.get('articles', [])

        if not nom_client or not telephone or not articles_recus:
            return jsonify({"error": "Informations manquantes ou panier vide"}), 400

        with get_db() as conn:
            with conn.cursor(row_factory=dict_row) as cur:
                cur.execute("SELECT id, nom, prix FROM produits;")
                catalogue = {p['id']: p for p in cur.fetchall()}

                total_calcule = 0.0
                articles_valides = []
                for item in articles_recus:
                    prod_db = catalogue.get(item.get('id'))
                    if prod_db:
                        prix_reel = float(prod_db['prix'])
                        total_calcule += prix_reel
                        articles_valides.append({"id": prod_db['id'], "nom": prod_db['nom'], "prix": prix_reel})

                if not articles_valides:
                    return jsonify({"error": "Aucun article valide dans le panier"}), 400

            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO commandes (nom_client, telephone, ville, adresse, mode_paiement, total, articles, statut)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, 'En préparation')
                    RETURNING id;
                    """,
                    (nom_client, telephone, ville, adresse, mode_paiement, total_calcule, json.dumps(articles_valides, ensure_ascii=False))
                )
                row = cur.fetchone()
                commande_id = row[0] if row else None
            conn.commit()
        return jsonify({"message": "Succès", "commande_id": commande_id}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# --- SUIVI DE COMMANDE ---
@app.route('/api/commandes/<int:commande_id>/statut', methods=['PUT'])
def modifier_statut_commande(commande_id):
    if not verifier_admin():
        return jsonify({"error": "Accès non autorisé"}), 401
    try:
        data = request.get_json()
        nouveau_statut = data.get('statut', 'En préparation')
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute("UPDATE commandes SET statut = %s WHERE id = %s;", (nouveau_statut, commande_id))
            conn.commit()
        return jsonify({"message": "Statut mis à jour"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/api/suivi/<int:commande_id>', methods=['GET'])
def suivre_commande(commande_id):
    try:
        telephone = request.args.get('telephone', '').replace(' ', '').strip()
        with get_db() as conn:
            with conn.cursor(row_factory=dict_row) as cur:
                cur.execute(
                    "SELECT id, nom_client, ville, mode_paiement, total, statut FROM commandes WHERE id = %s AND REPLACE(telephone, ' ', '') = %s;",
                    (commande_id, telephone)
                )
                commande = cur.fetchone()

        if not commande:
            return jsonify({"error": "Aucune commande trouvée avec ce numéro et ce téléphone."}), 404

        commande['total'] = float(commande['total'])
        commande['statut'] = commande.get('statut') or "En préparation"
        return jsonify(commande)
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# --- CONTACT (BREVO) ---
# --- CONTACT (BREVO) ---
@app.route('/api/contact', methods=['POST'])
def envoyer_contact():
    try:
        data = request.get_json()
        nom = html.escape(data.get('nom', 'Client'))
        email = data.get('email', '').strip()
        sujet = html.escape(data.get('sujet', 'Demande de contact'))
        message = html.escape(data.get('message', '')).replace('\n', '<br>')

        if not BREVO_API_KEY:
            return jsonify({"message": "Message enregistré (clé Brevo non configurée)."}), 200

        payload = {
            "sender": {"name": "Boutique Aurelia", "email": ADMIN_EMAIL},
            "to": [{"email": ADMIN_EMAIL}],
            "replyTo": {"email": email, "name": nom} if email else {"email": ADMIN_EMAIL},
            "subject": f"[{sujet}] Nouveau message de {nom}",
            "htmlContent": f"<p><strong>De :</strong> {nom} ({email})</p><p><strong>Message :</strong><br>{message}</p>"
        }

        req = urllib.request.Request(
            "https://brevo.com",
            data=json.dumps(payload).encode('utf-8'),
            headers={
                "accept": "application/json",
                "api-key": BREVO_API_KEY,
                "content-type": "application/json"
            },
            method="POST"
        )
        with urllib.request.urlopen(req, timeout=10) as res:
            res.read()

        return jsonify({"message": "Message envoyé avec succès !"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


if __name__ == '__main__':
    port = int(os.environ.get("PORT", 10000))
    app.run(host='0.0.0.0', port=port)
