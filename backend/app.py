"""
PackMY - Web-Based AI Destination Recommendation and Automated Itinerary
for Malaysian Tourism (Workshop 2, BAXU 3923)

Backend API:  python backend/app.py        (runs on http://127.0.0.1:5000)
Frontend UI:  cd frontend && npm run dev   (runs on http://localhost:3000)
"""
import os

from flask import Flask, jsonify
from flask_login import LoginManager
from sqlalchemy import inspect, text

from config import Config
from models import User, db

login_manager = LoginManager()


@login_manager.user_loader
def load_user(user_id):
    return db.session.get(User, int(user_id))


@login_manager.unauthorized_handler
def unauthorized():
    return jsonify({"error": "Authentication required."}), 401


def _ensure_schema_columns():
    """Safely add newly introduced columns on existing databases without losing data."""
    inspector = inspect(db.engine)
    if "user" in inspector.get_table_names():
        cols = {c["name"] for c in inspector.get_columns("user")}
        with db.engine.begin() as conn:
            if "phone" not in cols:
                conn.execute(text('ALTER TABLE "user" ADD COLUMN phone VARCHAR(30) DEFAULT \'\''))
            if "avatar_url" not in cols:
                conn.execute(text('ALTER TABLE "user" ADD COLUMN avatar_url VARCHAR(255) DEFAULT \'\''))


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    os.makedirs(os.path.join(app.root_path, "instance"), exist_ok=True)
    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)

    db.init_app(app)
    login_manager.init_app(app)

    from routes.api import api_bp
    from routes.booking_api import booking_bp
    app.register_blueprint(api_bp, url_prefix="/api")
    app.register_blueprint(booking_bp, url_prefix="/api")

    @app.route("/")
    def health():
        return jsonify({
            "status": "ok",
            "service": "PackMY Travel Booking & AI API",
            "frontend": "http://localhost:3000",
        })

    with app.app_context():
        db.create_all()
        _ensure_schema_columns()
        from seed_packages import seed_packages_if_empty
        seed_packages_if_empty()
    return app


if __name__ == "__main__":
    create_app().run(debug=True)
