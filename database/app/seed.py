from pathlib import Path
from .database import engine

if __name__ == "__main__":
    db = Path(__file__).resolve().parents[1] / "db"
    sql = "".join((db / name).read_text(encoding="utf8") for name in ("seed.sql", "seed_team.sql", "seed_real.sql") if (db / name).exists())
    with engine.begin() as conn:
        for statement in sql.split(";"):
            if statement.strip():
                conn.exec_driver_sql(statement, execution_options={"no_parameters": True})
    print("Seed imported.")
