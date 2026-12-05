"""add vocabulary

Revision ID: c41d7e5a9f02
Revises: ab2b8cca986e
Create Date: 2026-12-05 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c41d7e5a9f02'
down_revision: Union[str, Sequence[str], None] = 'ab2b8cca986e'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table('vocabularies',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('user_id', sa.Integer(), nullable=False),
    sa.Column('word', sa.String(length=100), nullable=False),
    sa.Column('part_of_speech', sa.String(length=30), nullable=True),
    sa.Column('meaning', sa.Text(), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], ),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('user_id', 'word', name='uq_vocabularies_user_word')
    )
    op.create_index(op.f('ix_vocabularies_created_at'), 'vocabularies', ['created_at'], unique=False)
    op.create_index(op.f('ix_vocabularies_user_id'), 'vocabularies', ['user_id'], unique=False)
    op.create_table('vocabulary_examples',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('vocabulary_id', sa.Integer(), nullable=False),
    sa.Column('sentence', sa.Text(), nullable=False),
    sa.Column('translation', sa.Text(), nullable=True),
    sa.ForeignKeyConstraint(['vocabulary_id'], ['vocabularies.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_vocabulary_examples_vocabulary_id'), 'vocabulary_examples', ['vocabulary_id'], unique=False)


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index(op.f('ix_vocabulary_examples_vocabulary_id'), table_name='vocabulary_examples')
    op.drop_table('vocabulary_examples')
    op.drop_index(op.f('ix_vocabularies_user_id'), table_name='vocabularies')
    op.drop_index(op.f('ix_vocabularies_created_at'), table_name='vocabularies')
    op.drop_table('vocabularies')
