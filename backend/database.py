
import sqlite3
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = BASE_DIR / "data" / "ambulance.db"


def get_db_connection():

    DB_PATH.parent.mkdir(exist_ok=True)

    connection = sqlite3.connect(DB_PATH)

    connection.row_factory = sqlite3.Row

    return connection


def init_db():

    connection = get_db_connection()

    # ======================================
    # USERS TABLE
    # ======================================

    connection.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL
        )
    """)

    # ======================================
    # AMBULANCES TABLE
    # ======================================

    connection.execute("""
        CREATE TABLE IF NOT EXISTS ambulances (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            vehicle_number TEXT UNIQUE NOT NULL,
            driver_name TEXT NOT NULL,
            zone TEXT NOT NULL,
            status TEXT DEFAULT 'Available'
        )
    """)

    # ======================================
    # EMERGENCY REQUESTS TABLE
    # ======================================

    connection.execute("""
        CREATE TABLE IF NOT EXISTS emergency_requests (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            patient_name TEXT NOT NULL,
            zone TEXT NOT NULL,
            emergency_type TEXT NOT NULL,
            priority TEXT NOT NULL,
            status TEXT DEFAULT 'Pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            assigned_ambulance_id INTEGER,
            assigned_at TIMESTAMP,
            FOREIGN KEY (assigned_ambulance_id)
                REFERENCES ambulances(id)
        )
    """)

    # ======================================
    # DATABASE MIGRATION
    # Add columns to an existing database
    # ======================================

    columns = connection.execute(
        "PRAGMA table_info(emergency_requests)"
    ).fetchall()

    existing_columns = [column["name"] for column in columns]

    if "assigned_ambulance_id" not in existing_columns:

        connection.execute("""
            ALTER TABLE emergency_requests
            ADD COLUMN assigned_ambulance_id INTEGER
        """)

    if "assigned_at" not in existing_columns:

        connection.execute("""
            ALTER TABLE emergency_requests
            ADD COLUMN assigned_at TIMESTAMP
        """)

    connection.commit()

    connection.close()


if __name__ == "__main__":

    init_db()

    print("Database created successfully!")
