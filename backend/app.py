
from flask import (
    Flask, render_template, jsonify,
    request, redirect, url_for, session
)

from functools import wraps
from werkzeug.security import generate_password_hash, check_password_hash
from pathlib import Path
import sys
import os

from database import init_db, get_db_connection


# ==========================================
# MACHINE LEARNING MODEL IMPORT
# ==========================================

BASE_DIR = Path(__file__).resolve().parent.parent

if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

from models.demand_prediction import predict_demand


# ==========================================
# FLASK APPLICATION
# ==========================================

app = Flask(
    __name__,
    template_folder="../frontend/templates",
    static_folder="../frontend/static"
)

# Secure secret key from environment variable
app.secret_key = os.environ.get(
    "SECRET_KEY",
    "local-demo-key"
)

init_db()


# ==========================================
# LOGIN REQUIRED
# ==========================================

def login_required(function):

    @wraps(function)
    def wrapper(*args, **kwargs):

        if "user_id" not in session:
            return redirect(url_for("login"))

        return function(*args, **kwargs)

    return wrapper


# ==========================================
# HOME PAGE
# ==========================================

@app.route("/")
def home():

    if "user_id" not in session:
        return redirect(url_for("login"))

    return render_template("index.html")


# ==========================================
# REGISTRATION
# ==========================================

@app.route("/register", methods=["GET", "POST"])
def register():

    if request.method == "POST":

        name = request.form.get("name", "").strip()
        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")

        if not name or not email or len(password) < 8:

            return render_template(
                "register.html",
                error="Enter all details. Password must have at least 8 characters."
            )

        connection = get_db_connection()

        try:

            hashed_password = generate_password_hash(password)

            connection.execute(
                """
                INSERT INTO users (name, email, password)
                VALUES (?, ?, ?)
                """,
                (name, email, hashed_password)
            )

            connection.commit()

            return redirect(url_for("login"))

        except Exception:

            return render_template(
                "register.html",
                error="Email already registered. Try another email."
            )

        finally:
            connection.close()

    return render_template("register.html")


# ==========================================
# LOGIN
# ==========================================

@app.route("/login", methods=["GET", "POST"])
def login():

    if request.method == "POST":

        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")

        connection = get_db_connection()

        user = connection.execute(
            "SELECT * FROM users WHERE email = ?",
            (email,)
        ).fetchone()

        connection.close()

        if user and check_password_hash(user["password"], password):

            session.clear()

            session["user_id"] = user["id"]
            session["user_name"] = user["name"]

            return redirect(url_for("home"))

        return render_template(
            "login.html",
            error="Invalid email or password."
        )

    return render_template("login.html")


# ==========================================
# LOGOUT
# ==========================================

@app.route("/logout")
def logout():

    session.clear()

    return redirect(url_for("login"))


# ==========================================
# USER PROFILE API
# ==========================================

@app.route("/api/profile", methods=["GET", "PUT"])
@login_required
def user_profile():

    connection = get_db_connection()

    if request.method == "GET":

        user = connection.execute(
            """
            SELECT id, name, email
            FROM users
            WHERE id=?
            """,
            (session["user_id"],)
        ).fetchone()

        connection.close()

        if user is None:

            return jsonify({
                "error": "User not found."
            }), 404

        return jsonify(dict(user))

    data = request.get_json() or {}

    name = data.get("name", "").strip()
    email = data.get("email", "").strip().lower()

    if not name or not email:

        connection.close()

        return jsonify({
            "error": "Name and email are required."
        }), 400

    try:

        connection.execute(
            """
            UPDATE users
            SET name=?, email=?
            WHERE id=?
            """,
            (name, email, session["user_id"])
        )

        connection.commit()

        session["user_name"] = name

        return jsonify({
            "success": True,
            "message": "Profile updated successfully!",
            "name": name,
            "email": email
        })

    except Exception:

        connection.rollback()

        return jsonify({
            "error": "Email already exists or profile update failed."
        }), 400

    finally:
        connection.close()


# ==========================================
# DASHBOARD API
# ==========================================

@app.route("/api/dashboard")
@login_required
def dashboard():

    connection = get_db_connection()

    total = connection.execute(
        "SELECT COUNT(*) FROM ambulances"
    ).fetchone()[0]

    available = connection.execute(
        "SELECT COUNT(*) FROM ambulances WHERE status='Available'"
    ).fetchone()[0]

    busy = connection.execute(
        "SELECT COUNT(*) FROM ambulances WHERE status='Busy'"
    ).fetchone()[0]

    maintenance = connection.execute(
        "SELECT COUNT(*) FROM ambulances WHERE status='Maintenance'"
    ).fetchone()[0]

    connection.close()

    return jsonify({
        "total_ambulances": total,
        "available_ambulances": available,
        "busy_ambulances": busy,
        "maintenance_ambulances": maintenance
    })


# ==========================================
# ADD AND VIEW AMBULANCES
# ==========================================

@app.route("/api/ambulances", methods=["GET", "POST"])
@login_required
def ambulances():

    connection = get_db_connection()

    if request.method == "POST":

        data = request.get_json() or {}

        try:

            connection.execute(
                """
                INSERT INTO ambulances
                (vehicle_number, driver_name, zone, status)
                VALUES (?, ?, ?, ?)
                """,
                (
                    data["vehicle_number"],
                    data["driver_name"],
                    data["zone"],
                    data.get("status", "Available")
                )
            )

            connection.commit()

            return jsonify({
                "message": "Ambulance added successfully!"
            }), 201

        except Exception:

            return jsonify({
                "error": "Could not add ambulance. Check vehicle number."
            }), 400

        finally:
            connection.close()

    records = connection.execute(
        "SELECT * FROM ambulances ORDER BY id DESC"
    ).fetchall()

    connection.close()

    return jsonify([dict(row) for row in records])


# ==========================================
# UPDATE AMBULANCE
# ==========================================

@app.route("/api/ambulances/<int:id>", methods=["PUT"])
@login_required
def update_ambulance(id):

    data = request.get_json() or {}

    connection = get_db_connection()

    cursor = connection.execute(
        """
        UPDATE ambulances
        SET driver_name=?, zone=?, status=?
        WHERE id=?
        """,
        (
            data["driver_name"],
            data["zone"],
            data["status"],
            id
        )
    )

    connection.commit()

    updated = cursor.rowcount

    connection.close()

    if updated == 0:

        return jsonify({
            "error": "Ambulance not found."
        }), 404

    return jsonify({
        "message": "Ambulance updated successfully!"
    })


# ==========================================
# DELETE AMBULANCE
# ==========================================

@app.route("/api/ambulances/<int:id>", methods=["DELETE"])
@login_required
def delete_ambulance(id):

    connection = get_db_connection()

    cursor = connection.execute(
        "DELETE FROM ambulances WHERE id=?",
        (id,)
    )

    connection.commit()

    deleted = cursor.rowcount

    connection.close()

    if deleted == 0:

        return jsonify({
            "error": "Ambulance not found."
        }), 404

    return jsonify({
        "message": "Ambulance deleted successfully!"
    })


# ==========================================
# EMERGENCY REQUESTS - ADD AND VIEW
# ==========================================

@app.route("/api/emergency-requests", methods=["GET", "POST"])
@login_required
def emergency_requests():

    connection = get_db_connection()

    if request.method == "POST":

        data = request.get_json() or {}

        patient_name = data.get("patient_name", "").strip()
        zone = data.get("zone", "").strip()
        emergency_type = data.get("emergency_type", "").strip()
        priority = data.get("priority", "").strip().title()

        if not all([
            patient_name,
            zone,
            emergency_type,
            priority
        ]):

            connection.close()

            return jsonify({
                "error": "Please enter all emergency details."
            }), 400

        if priority not in ["High", "Medium", "Low"]:

            connection.close()

            return jsonify({
                "error": "Invalid priority."
            }), 400

        connection.execute(
            """
            INSERT INTO emergency_requests
            (patient_name, zone, emergency_type, priority)
            VALUES (?, ?, ?, ?)
            """,
            (
                patient_name,
                zone,
                emergency_type,
                priority
            )
        )

        connection.commit()
        connection.close()

        return jsonify({
            "message": "Emergency request added successfully!"
        }), 201

    records = connection.execute(
        """
        SELECT
            emergency_requests.*,
            ambulances.vehicle_number,
            ambulances.driver_name
        FROM emergency_requests

        LEFT JOIN ambulances
        ON emergency_requests.assigned_ambulance_id = ambulances.id

        ORDER BY emergency_requests.id DESC
        """
    ).fetchall()

    connection.close()

    return jsonify([dict(row) for row in records])


# ==========================================
# UPDATE EMERGENCY REQUEST STATUS
# ==========================================

@app.route("/api/emergency-requests/<int:id>", methods=["PUT"])
@login_required
def update_emergency_request(id):

    data = request.get_json() or {}

    status = data.get("status", "").strip().title()

    if status not in ["Pending", "Assigned", "Completed"]:

        return jsonify({
            "error": "Invalid emergency request status."
        }), 400

    connection = get_db_connection()

    cursor = connection.execute(
        """
        UPDATE emergency_requests
        SET status=?
        WHERE id=?
        """,
        (status, id)
    )

    connection.commit()

    updated = cursor.rowcount

    connection.close()

    if updated == 0:

        return jsonify({
            "error": "Emergency request not found."
        }), 404

    return jsonify({
        "message": "Emergency request status updated successfully!"
    })


# ==========================================
# SUGGEST AVAILABLE AMBULANCES
# ==========================================

@app.route("/api/emergency-requests/<int:id>/suggest", methods=["GET"])
@login_required
def suggest_ambulance(id):

    connection = get_db_connection()

    emergency = connection.execute(
        """
        SELECT * FROM emergency_requests
        WHERE id=?
        """,
        (id,)
    ).fetchone()

    if emergency is None:

        connection.close()

        return jsonify({
            "error": "Emergency request not found."
        }), 404

    ambulances_list = connection.execute(
        """
        SELECT * FROM ambulances

        WHERE status='Available'

        ORDER BY
            CASE
                WHEN LOWER(TRIM(zone)) =
                     LOWER(TRIM(?)) THEN 0
                ELSE 1
            END,

            id ASC
        """,
        (emergency["zone"],)
    ).fetchall()

    connection.close()

    return jsonify({
        "emergency_request": dict(emergency),

        "suggested_ambulances": [
            dict(ambulance)
            for ambulance in ambulances_list
        ],

        "message": (
            "Available demo ambulances found."
            if ambulances_list
            else "No available ambulances found."
        )
    })


# ==========================================
# CONFIRM AMBULANCE ASSIGNMENT
# ==========================================

@app.route(
    "/api/emergency-requests/<int:id>/assign",
    methods=["POST"]
)
@login_required
def assign_ambulance(id):

    data = request.get_json() or {}

    ambulance_id = data.get("ambulance_id")

    if not ambulance_id:

        return jsonify({
            "error": "Please select an ambulance."
        }), 400

    connection = get_db_connection()

    try:

        connection.execute("BEGIN IMMEDIATE")

        emergency = connection.execute(
            """
            SELECT * FROM emergency_requests
            WHERE id=?
            """,
            (id,)
        ).fetchone()

        if emergency is None:

            connection.rollback()

            return jsonify({
                "error": "Emergency request not found."
            }), 404

        if emergency["assigned_ambulance_id"] is not None:

            connection.rollback()

            return jsonify({
                "error": "This request already has an assigned ambulance."
            }), 409

        ambulance = connection.execute(
            """
            SELECT * FROM ambulances
            WHERE id=? AND status='Available'
            """,
            (ambulance_id,)
        ).fetchone()

        if ambulance is None:

            connection.rollback()

            return jsonify({
                "error": "Selected ambulance is no longer available."
            }), 409

        connection.execute(
            """
            UPDATE ambulances
            SET status='Busy'
            WHERE id=? AND status='Available'
            """,
            (ambulance_id,)
        )

        connection.execute(
            """
            UPDATE emergency_requests
            SET assigned_ambulance_id=?,
                assigned_at=CURRENT_TIMESTAMP,
                status='Assigned'
            WHERE id=?
            """,
            (ambulance_id, id)
        )

        connection.commit()

        return jsonify({
            "message": "Ambulance assigned successfully!",
            "ambulance_number": ambulance["vehicle_number"],
            "driver_name": ambulance["driver_name"]
        })

    except Exception as error:

        connection.rollback()

        print("Assignment Error:", error)

        return jsonify({
            "error": "Unable to assign ambulance."
        }), 500

    finally:

        connection.close()


# ==========================================
# ASSIGNMENT HISTORY API
# ==========================================

@app.route("/api/assignment-history")
@login_required
def assignment_history():

    connection = get_db_connection()

    records = connection.execute(
        """
        SELECT
            emergency_requests.id AS request_id,
            emergency_requests.patient_name,
            emergency_requests.zone,
            emergency_requests.emergency_type,
            emergency_requests.priority,
            emergency_requests.status,
            emergency_requests.assigned_at,
            ambulances.vehicle_number,
            ambulances.driver_name

        FROM emergency_requests

        INNER JOIN ambulances
        ON emergency_requests.assigned_ambulance_id = ambulances.id

        ORDER BY emergency_requests.assigned_at DESC
        """
    ).fetchall()

    connection.close()

    return jsonify([
        dict(row) for row in records
    ])


# ==========================================
# ML - EMERGENCY DEMAND PREDICTION API
# ==========================================

@app.route("/api/demand-prediction", methods=["GET"])
@login_required
def demand_prediction():

    zones = ["Zone A", "Zone B", "Zone C", "Zone D"]

    try:

        hour = int(request.args.get("hour", 18))
        weekend = int(request.args.get("weekend", 0))

        if not 0 <= hour <= 23:

            return jsonify({
                "error": "Hour must be between 0 and 23."
            }), 400

        if weekend not in [0, 1]:

            return jsonify({
                "error": "Weekend must be 0 or 1."
            }), 400

        selected_zone = request.args.get("zone")

        if selected_zone:

            if selected_zone not in zones:

                return jsonify({
                    "error": "Invalid zone."
                }), 400

            result = predict_demand(
                selected_zone,
                hour,
                weekend
            )

            predictions = {
                selected_zone: result
            }

        else:

            predictions = {}

            for zone in zones:

                result = predict_demand(
                    zone,
                    hour,
                    weekend
                )

                predictions[zone] = result

        return jsonify({
            "success": True,
            "hour": hour,
            "weekend": weekend,
            "predictions": predictions,
            "note": "Educational demo predictions using synthetic sample data. Not for real emergency dispatch."
        })

    except (ValueError, TypeError):

        return jsonify({
            "error": "Invalid prediction input."
        }), 400

    except Exception as error:

        print("Prediction Error:", error)

        return jsonify({
            "error": "Unable to generate demand prediction."
        }), 500


# ==========================================
# RUN APPLICATION
# ==========================================

if __name__ == "__main__":

    app.run(
        host="0.0.0.0",
        port=5000,
        debug=True
    )
