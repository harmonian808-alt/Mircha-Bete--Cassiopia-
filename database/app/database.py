import os
from sqlalchemy import create_engine

url = os.environ.get("DATABASE_URL", "postgresql+psycopg://mircha:mircha_dev@localhost:5432/mircha_bete")
if url.startswith("postgresql://"):
    url = "postgresql+psycopg://" + url[len("postgresql://"):]
engine = create_engine(url, pool_pre_ping=True)
