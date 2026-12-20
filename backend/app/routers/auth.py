from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import User
from app.schemas.auth import DemoLoginRequest, UserOut
from app.services.serializers import serialize_user

router = APIRouter(prefix="/api/auth", tags=["Auth"])


@router.get("/demo-users", response_model=list[UserOut])
def list_demo_users(db: Session = Depends(get_db)):
    users = db.query(User).options(joinedload(User.restaurant)).order_by(User.id.asc()).all()
    return [serialize_user(u) for u in users]


@router.post("/demo-login", response_model=UserOut)
def demo_login(payload: DemoLoginRequest, db: Session = Depends(get_db)):
    query = db.query(User).options(joinedload(User.restaurant))
    user = None
    if payload.user_id is not None:
        user = query.filter(User.id == payload.user_id).first()
    elif payload.role is not None:
        user = query.filter(User.role == payload.role.upper()).order_by(User.id.asc()).first()
    else:
        user = query.filter(User.role == "STUDENT").order_by(User.id.asc()).first()

    if not user:
        raise HTTPException(status_code=404, detail="Demo user not found")

    return serialize_user(user)
