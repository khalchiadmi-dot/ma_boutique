import os
import json
import html
import urllib.request
from flask import Flask, request, jsonify
from flask_cors import CORS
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


def verifier_admin():
    return request.headers.get("X-Admin-Password") == ADMIN_PASSWORD


@app.route('/')
def home():
    return jsonify({"status": "API Boutique Aurelia opérationnelle"})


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
                    else:
                        prix_fallback = float(item.get('prix', 0))
                        total_calcule += prix_fallback
                        articles_valides.append({"nom": item.get('nom', 'Article'), "prix": prix_fallback})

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
@app.route('/api/contact', methods=['POST'])
def envoyer_contact():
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
        "htmlContent": f"<p><strong>Nom :</strong> {nom}</p><p><strong>Email :</strong> {html.escape(email)}</p><p><strong>Sujet :</strong> {sujet}</p><p><strong>Message :</strong><br>{message}</p>"
    }

    url_brevo = "https://api." + "brevo.com" + "/v3/smtp/email"

    req = urllib.request.Request(
        url_brevo,
        data=json.dumps(payload).encode('utf-8'),
        headers={
            "accept": "application/json",
            "api-key": BREVO_API_KEY,
            "content-type": "application/json",
            "User-Agent": "Mozilla/5.0"
        },
        method="POST"
    )

    try:
        urllib.request.urlopen(req)
        return jsonify({"message": "Message envoyé avec succès !"}), 200
    except urllib.error.HTTPError as e:
        details = e.read().decode('utf-8')
        return jsonify({"error": f"Erreur Brevo ({e.code}): {details}"}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500


if __name__ == '__main__':
    port = int(os.environ.get("PORT", 10000))
    app.run(host='0.0.0.0', port=port)
