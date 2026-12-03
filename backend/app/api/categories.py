from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session
import cloudinary
import cloudinary.uploader

from app.api.deps import require_admin
from app.database.session import get_db
from app.models.models import Category, Product
from app.schemas.schemas import CategoryIn, CategoryOut, CategoryImageIn

router = APIRouter(prefix="/categories", tags=["categories"])


def out(db: Session, c: Category) -> CategoryOut:
    # Kept for write operations where only one category is being returned.
    n = db.scalar(
        select(func.count(Product.id)).where(Product.category_id == c.id)
    ) or 0
    return CategoryOut(
        id=c.id,
        name=c.name,
        product_count=n,
        image_url=c.image_url,
    )


def unique(db: Session, name: str, skip: int | None = None) -> str:
    name = name.strip()
    other = db.scalar(
        select(Category).where(func.lower(Category.name) == name.lower())
    )
    if not name or (other and other.id != skip):
        raise HTTPException(
            409 if name else 422,
            "That category already exists" if name else "Enter a category name",
        )
    return name


@router.get("", response_model=list[CategoryOut])
def list_categories(db: Session = Depends(get_db)):
    # One grouped query replaces the previous category query plus one COUNT
    # query per category (N+1 query pattern).
    rows = db.execute(
        select(
            Category,
            func.count(Product.id).label("product_count"),
        )
        .outerjoin(Product, Product.category_id == Category.id)
        .group_by(Category.id)
        .order_by(Category.id)
    ).all()

    return [
        CategoryOut(
            id=category.id,
            name=category.name,
            product_count=count,
            image_url=category.image_url,
        )
        for category, count in rows
    ]


@router.post(
    "",
    response_model=CategoryOut,
    status_code=201,
    dependencies=[Depends(require_admin)],
)
def create_category(body: CategoryIn, db: Session = Depends(get_db)):
    c = Category(name=unique(db, body.name))
    db.add(c)
    db.commit()
    db.refresh(c)
    return out(db, c)


@router.put(
    "/{cid}",
    response_model=CategoryOut,
    dependencies=[Depends(require_admin)],
)
def rename_category(cid: int, body: CategoryIn, db: Session = Depends(get_db)):
    c = db.get(Category, cid)
    if not c:
        raise HTTPException(404, "Category not found")
    c.name = unique(db, body.name, skip=cid)
    db.commit()
    db.refresh(c)
    return out(db, c)


@router.put(
    "/{cid}/image",
    response_model=CategoryOut,
    dependencies=[Depends(require_admin)],
)
def update_category_image(
    cid: int,
    body: CategoryImageIn,
    db: Session = Depends(get_db),
):
    c = db.get(Category, cid)
    if not c:
        raise HTTPException(404, "Category not found")

    cfg = cloudinary.config()
    allowed = f"https://res.cloudinary.com/{cfg.cloud_name}/"
    if not cfg.cloud_name or not body.url.startswith(allowed):
        raise HTTPException(
            422,
            "Please upload a valid image to this Cloudinary account",
        )

    old_id = c.image_public_id
    c.image_url = body.url
    c.image_public_id = body.public_id
    db.commit()
    db.refresh(c)

    if old_id and old_id != body.public_id:
        try:
            cloudinary.uploader.destroy(old_id, resource_type="image")
        except Exception:
            pass

    return out(db, c)


@router.delete(
    "/{cid}/image",
    response_model=CategoryOut,
    dependencies=[Depends(require_admin)],
)
def remove_category_image(cid: int, db: Session = Depends(get_db)):
    c = db.get(Category, cid)
    if not c:
        raise HTTPException(404, "Category not found")

    old_id = c.image_public_id
    c.image_url = None
    c.image_public_id = None
    db.commit()
    db.refresh(c)

    if old_id:
        try:
            cloudinary.uploader.destroy(old_id, resource_type="image")
        except Exception:
            pass

    return out(db, c)


@router.delete(
    "/{cid}",
    status_code=204,
    dependencies=[Depends(require_admin)],
)
def delete_category(cid: int, db: Session = Depends(get_db)):
    c = db.get(Category, cid)
    if not c:
        raise HTTPException(404, "Category not found")

    product_count = db.scalar(
        select(func.count(Product.id)).where(Product.category_id == cid)
    ) or 0
    if product_count:
        raise HTTPException(
            409,
            "Move or delete this category's products first",
        )

    old_id = c.image_public_id
    db.delete(c)
    db.commit()

    if old_id:
        try:
            cloudinary.uploader.destroy(old_id, resource_type="image")
        except Exception:
            pass
