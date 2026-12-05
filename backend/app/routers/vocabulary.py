from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.db import get_db
from app.models import User, Vocabulary, VocabularyExample
from app.schemas import VocabularyCreate, VocabularyOut

router = APIRouter(prefix="/vocabulary", tags=["vocabulary"])


@router.post("", response_model=VocabularyOut, status_code=status.HTTP_201_CREATED)
def save_vocabulary(
    payload: VocabularyCreate,
    response: Response,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """新增一個單字與例句。同一個字已存在時改為更新（意思與例句整組換掉），回 200 而不是 201。"""
    word = payload.word.strip().lower()
    if not word:
        raise HTTPException(422, "word must not be blank")
    examples = [
        VocabularyExample(sentence=e.sentence.strip(), translation=e.translation)
        for e in payload.examples
    ]
    vocab = db.scalar(select(Vocabulary).where(Vocabulary.user_id == user.id, Vocabulary.word == word))
    if vocab is None:
        vocab = Vocabulary(user_id=user.id, word=word)
        db.add(vocab)
    else:
        response.status_code = status.HTTP_200_OK
    vocab.part_of_speech = payload.part_of_speech
    vocab.meaning = payload.meaning
    vocab.examples = examples
    db.commit()
    db.refresh(vocab)
    return vocab


@router.get("", response_model=list[VocabularyOut])
def list_vocabulary(
    q: str | None = Query(None, min_length=1, description="關鍵字，不分大小寫比對單字與意思"),
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    stmt = select(Vocabulary).where(Vocabulary.user_id == user.id)
    if q:
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(or_(Vocabulary.word.ilike(pattern), Vocabulary.meaning.ilike(pattern)))
    stmt = stmt.order_by(Vocabulary.created_at.desc(), Vocabulary.id.desc()).limit(limit).offset(offset)
    return db.scalars(stmt).all()


@router.delete("/{vocabulary_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_vocabulary(
    vocabulary_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> None:
    """永久刪除一個單字及其例句。"""
    vocab = db.get(Vocabulary, vocabulary_id)
    if vocab is None or vocab.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Vocabulary not found")
    db.delete(vocab)
    db.commit()
