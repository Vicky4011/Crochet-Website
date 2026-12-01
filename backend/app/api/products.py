import json
import cloudinary
from cloudinary.utils import api_sign_request
import time

from fastapi import (
    APIRouter,
    Depends,
    HTTPException
)

from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import require_admin
from app.database.session import get_db
from app.models.models import Category, Product, ProductImage
from app.schemas.schemas import (
    ProductOut,
    StatusIn,
    ProductCreateIn,
    ProductUpdateIn
)
from app.services import images as imgs


router = APIRouter(prefix="/products", tags=["products"])

@router.post(
    "/upload-signature",
    dependencies=[Depends(require_admin)]
)
def create_upload_signature():
    config = cloudinary.config()

    if not all([
        config.cloud_name,
        config.api_key,
        config.api_secret
    ]):
        raise HTTPException(
            503,
            "Cloudinary is not configured properly."
        )

    timestamp = int(time.time())

    params = {
        "timestamp": timestamp,
        "folder": "crochet-store"
    }

    signature = api_sign_request(
        params,
        config.api_secret
    )

    return {
        "signature": signature,
        "timestamp": timestamp,
        "api_key": config.api_key,
        "cloud_name": config.cloud_name,
        "folder": "crochet-store"
    }

_load = (
    selectinload(Product.images),
    selectinload(Product.category)
)


def serialize(p: Product) -> ProductOut:
    ordered_images = sorted(
        p.images,
        key=lambda image: (
            not image.is_primary,
            image.id
        )
    )

    return ProductOut(
        id=p.id,
        name=p.name,
        description=p.description,
        price=p.price,
        status=p.status,
        featured=p.featured,
        best=p.best,
        specs=p.specs or [],
        category=p.category.name,
        category_id=p.category_id,
        created_at=p.created_at,
        images=[
            {
                "id": image.id,
                "url": imgs.optimized(image.url),
                "is_primary": image.is_primary
            }
            for image in ordered_images
        ]
    )


def get_or_404(db: Session, pid: int) -> Product:
    p = db.scalar(
        select(Product)
        .options(*_load)
        .where(Product.id == pid)
    )

    if not p:
        raise HTTPException(404, "Product not found")

    return p


def parse_list(
    raw: str | None,
    what: str,
    max_items: int,
    cast=str
) -> list:
    try:
        value = json.loads(raw or "[]")

        if not isinstance(value, list) or len(value) > max_items:
            raise ValueError

        return [
            cast(item) if cast is not str else str(item)[:120]
            for item in value
        ]

    except (ValueError, TypeError):
        raise HTTPException(
            422,
            f"{what} must be a JSON list of up to {max_items} items"
        )


def check_category(db: Session, cid: int) -> None:
    if not db.get(Category, cid):
        raise HTTPException(422, "That category doesn't exist")


def set_primary_image(
    images: list[ProductImage],
    image_id: int | None = None,
    new_index: int | None = None
):
    if not images:
        return

    selected = None

    if image_id is not None:
        selected = next(
            (image for image in images if image.id == image_id),
            None
        )

        if selected is None:
            raise HTTPException(
                422,
                "Selected main image does not belong to this product"
            )

    elif new_index is not None:
        if new_index < 0 or new_index >= len(images):
            raise HTTPException(422, "Invalid main image selection")

        selected = images[new_index]

    else:
        selected = next(
            (image for image in images if image.is_primary),
            images[0]
        )

    for image in images:
        image.is_primary = image is selected


@router.get("", response_model=list[ProductOut])
def list_products(
    category: str | None = None,
    status: str | None = None,
    q: str | None = None,
    db: Session = Depends(get_db)
):
    stmt = (
        select(Product)
        .options(*_load)
        .order_by(Product.id.desc())
    )

    if category:
        stmt = stmt.join(Category).where(Category.name == category)

    if status in ("available", "sold"):
        stmt = stmt.where(Product.status == status)

    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                Product.name.ilike(like),
                Product.description.ilike(like)
            )
        )

    return [serialize(p) for p in db.scalars(stmt)]


@router.get("/{pid}", response_model=ProductOut)
def get_product(
    pid: int,
    db: Session = Depends(get_db)
):
    return serialize(get_or_404(db, pid))


@router.post(
    "",
    response_model=ProductOut,
    status_code=201,
    dependencies=[Depends(require_admin)]
)
def create_product(
    body: ProductCreateIn,
    db: Session = Depends(get_db)
):
    check_category(db, body.category_id)

    imgs.verify_uploaded(body.images)

    if body.images and body.primary_image_index is not None:
        if not 0 <= body.primary_image_index < len(body.images):
            raise HTTPException(422, "Invalid main image selection")

    image_records = [
        ProductImage(
            url=image.url,
            public_id=image.public_id,
            is_primary=(
                index == (
                    body.primary_image_index
                    if body.primary_image_index is not None
                    else 0
                )
            )
        )
        for index, image in enumerate(body.images)
    ]

    p = Product(
        name=body.name.strip(),
        description=body.description.strip(),
        price=body.price,
        category_id=body.category_id,
        status=body.status,
        featured=body.featured,
        best=body.best,
        specs=body.specs,
        images=image_records
    )

    try:
        db.add(p)
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(500, "Couldn't save the product")

    return serialize(get_or_404(db, p.id))

@router.put(
    "/{pid}",
    response_model=ProductOut,
    dependencies=[Depends(require_admin)]
)
def update_product(
    pid: int,
    body: ProductUpdateIn,
    db: Session = Depends(get_db)
):
    p = get_or_404(db, pid)

    if "images" in body.model_fields_set:
        imgs.verify_uploaded(body.images)

    if body.category_id is not None:
        check_category(db, body.category_id)
        p.category_id = body.category_id

    for key in (
        "name",
        "description",
        "price",
        "status",
        "featured",
        "best",
        "specs"
    ):
        if key in body.model_fields_set:
            value = getattr(body, key)
            if value is not None:
                if key in ("name", "description"):
                    value = value.strip()
                setattr(p, key, value)

    drop = set(body.remove_image_ids)
    gone = [image for image in p.images if image.id in drop]
    gone_public_ids = [image.public_id for image in gone]

    new_images = (
        body.images
        if "images" in body.model_fields_set
        else []
    )

    remaining_count = len(p.images) - len(gone) + len(new_images)

    if remaining_count > 8:
        raise HTTPException(422, "A product can have up to 8 images")

    for image in gone:
        p.images.remove(image)

    new_records = [
        ProductImage(
            url=image.url,
            public_id=image.public_id,
            is_primary=False
        )
        for image in new_images
    ]

    p.images.extend(new_records)

    if body.primary_image_new_index is not None:
        if not 0 <= body.primary_image_new_index < len(new_records):
            raise HTTPException(422, "Invalid new main image selection")

        selected = new_records[body.primary_image_new_index]

        for image in p.images:
            image.is_primary = image is selected

    elif body.primary_image_id is not None:
        set_primary_image(
            p.images,
            image_id=body.primary_image_id
        )

    else:
        set_primary_image(p.images)

    try:
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(500, "Couldn't update the product")

    db.expire_all()

    # Delete removed images from Cloudinary after the database commit.
    try:
        import asyncio
        if gone_public_ids:
            asyncio.run(imgs.delete_all(gone_public_ids))
    except Exception:
        pass

    return serialize(get_or_404(db, pid))

@router.patch(
    "/{pid}/status",
    response_model=ProductOut,
    dependencies=[Depends(require_admin)]
)
def set_status(
    pid: int,
    body: StatusIn,
    db: Session = Depends(get_db)
):
    p = get_or_404(db, pid)
    p.status = body.status

    db.commit()

    return serialize(p)


@router.delete(
    "/{pid}",
    status_code=204,
    dependencies=[Depends(require_admin)]
)
async def delete_product(
    pid: int,
    db: Session = Depends(get_db)
):
    p = get_or_404(db, pid)

    image_ids = [image.public_id for image in p.images]

    db.delete(p)
    db.commit()

    await imgs.delete_all(image_ids)