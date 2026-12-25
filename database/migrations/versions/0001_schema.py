from alembic import op
from pathlib import Path

revision = "0001_schema"
down_revision = None
branch_labels = None
depends_on = None

def upgrade():
    schema = (Path(__file__).resolve().parents[2] / "db/schema.sql").read_text(encoding="utf-8")
    for statement in schema.split(";"):
        if statement.strip():
            op.execute(statement)

def downgrade():
    for name in ["comparable_listings", "current_listings"]:
        op.execute("DROP VIEW " + name)
    for name in ["duplicate_decisions", "listing_observations", "listings",
                 "dataset_snapshots", "area_aliases", "areas", "sources"]:
        op.execute("DROP TABLE " + name)
