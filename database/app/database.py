import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import create_engine

# Load environment variables from database/.env
ENV_PATH = Path(__file__).resolve().parents[1] / ".env"
load_dotenv(ENV_PATH)

# Get Neon database connection string
url = os.getenv("DATABASE_URL")

if not url:
    raise ValueError("DATABASE_URL is missing from database/.env")

# Make sure SQLAlchemy uses the psycopg driver
if url.startswith("postgres://"):
    url = "postgresql+psycopg://" + url[len("postgres://"):]

elif url.startswith("postgresql://"):
    url = "postgresql+psycopg://" + url[len("postgresql://"):]

engine = create_engine(url, pool_pre_ping=True)

