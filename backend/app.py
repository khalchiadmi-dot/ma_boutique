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
        if __name__ == '__main__':
         port = int(os.environ.get("PORT", 10000))
    app.run(host='0.0.0.0', port=port)

