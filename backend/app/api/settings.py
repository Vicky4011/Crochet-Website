from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_admin
from app.database.session import get_db
from app.models.models import SiteSettings, ProductImage
from app.schemas.schemas import SettingsIn, SettingsOut
from app.services import images as imgs

router = APIRouter(prefix="/settings", tags=["settings"])


def serialize_settings(settings: SiteSettings, db: Session) -> SettingsOut:
    # Fetch both selected images in one query instead of two separate db.get()
    # calls. This keeps the settings endpoint to two database round trips.
    image_ids = [
        image_id
        for image_id in (
            settings.homepage_image_id,
            settings.about_image_id,
        )
        if image_id is not None
    ]

    images_by_id = {}
    if image_ids:
        images_by_id = {
            image.id: image
            for image in db.scalars(
                select(ProductImage).where(ProductImage.id.in_(set(image_ids)))
            )
        }

    homepage_image = images_by_id.get(settings.homepage_image_id)
    about_image = images_by_id.get(settings.about_image_id)

    return SettingsOut(
        businessName=settings.business_name,
        whatsapp=settings.whatsapp,
        email=settings.email,
        phone=settings.phone,
        homepageImageId=settings.homepage_image_id,
        aboutImageId=settings.about_image_id,
        homepageImageUrl=(
            imgs.optimized(homepage_image.url) if homepage_image else None
        ),
        aboutImageUrl=(
            imgs.optimized(about_image.url) if about_image else None
        ),
    )


@router.get("", response_model=SettingsOut)
def get_settings(db: Session = Depends(get_db)):
    settings = db.get(SiteSettings, 1)
    if not settings:
        raise HTTPException(404, "Website settings not found")
    return serialize_settings(settings, db)


@router.put(
    "",
    response_model=SettingsOut,
    dependencies=[Depends(require_admin)],
)
def update_settings(body: SettingsIn, db: Session = Depends(get_db)):
    settings = db.get(SiteSettings, 1)
    if not settings:
        raise HTTPException(404, "Website settings not found")

    for image_id in (body.homepage_image_id, body.about_image_id):
        if image_id is not None and not db.get(ProductImage, image_id):
            raise HTTPException(
                422,
                "One of the selected images does not exist",
            )

    settings.business_name = body.business_name
    settings.whatsapp = body.whatsapp
    settings.email = body.email
    settings.phone = body.phone
    settings.homepage_image_id = body.homepage_image_id
    settings.about_image_id = body.about_image_id

    db.commit()
    db.refresh(settings)
    return serialize_settings(settings, db)
