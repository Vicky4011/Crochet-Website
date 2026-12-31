import datetime as dt
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class LoginIn(BaseModel):
    email: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=1, max_length=200)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class ImageOut(BaseModel):
    id: int
    url: str
    is_primary: bool = False


class ProductOut(BaseModel):
    id: int
    name: str
    description: str
    price: int
    status: Literal["available", "sold"]
    featured: bool
    best: bool
    specs: list[str]
    category: str
    category_id: int
    images: list[ImageOut]
    created_at: dt.datetime


class StatusIn(BaseModel):
    status: Literal["available", "sold"]


class CategoryIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)


class CategoryOut(BaseModel):
    id: int
    name: str
    product_count: int
    image_url: str | None = None


class CategoryImageIn(BaseModel):
    url: str = Field(min_length=1, max_length=2048)
    public_id: str = Field(min_length=1, max_length=255)


class SettingsIn(BaseModel):
    model_config = ConfigDict(
        populate_by_name=True,
        from_attributes=True
    )

    business_name: str = Field(
        alias="businessName",
        min_length=1,
        max_length=120
    )

    whatsapp: str = Field(
        min_length=10,
        max_length=20,
        pattern=r"^\d+$"
    )

    email: str = Field(default="", max_length=255)
    phone: str = Field(default="", max_length=40)

    homepage_image_id: int | None = Field(
        default=None,
        alias="homepageImageId"
    )

    about_image_id: int | None = Field(
        default=None,
        alias="aboutImageId"
    )

    intro_image_ids: list[int | None] = Field(
        default_factory=list,
        alias="introImageIds",
        max_length=6
    )


class SettingsOut(SettingsIn):
    homepage_image_url: str | None = Field(
        default=None,
        alias="homepageImageUrl"
    )

    about_image_url: str | None = Field(
        default=None,
        alias="aboutImageUrl"
    )

    intro_image_urls: list[str | None] = Field(
        default_factory=list,
        alias="introImageUrls"
    )

class CloudinaryImageIn(BaseModel):
    url: str = Field(min_length=1, max_length=2048)
    public_id: str = Field(min_length=1, max_length=255)


class ProductCreateIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    description: str = Field(default="", max_length=2000)
    price: int = Field(gt=0, le=10_000_000)
    category_id: int
    status: Literal["available", "sold"] = "available"
    featured: bool = False
    best: bool = False
    specs: list[str] = Field(default_factory=list, max_length=8)
    images: list[CloudinaryImageIn] = Field(default_factory=list, max_length=8)
    primary_image_index: int | None = None


class ProductUpdateIn(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    description: str | None = Field(default=None, max_length=2000)
    price: int | None = Field(default=None, gt=0, le=10_000_000)
    category_id: int | None = None
    status: Literal["available", "sold"] | None = None
    featured: bool | None = None
    best: bool | None = None
    specs: list[str] | None = Field(default=None, max_length=8)
    images: list[CloudinaryImageIn] = Field(default_factory=list, max_length=8)
    remove_image_ids: list[int] = Field(default_factory=list, max_length=20)
    primary_image_id: int | None = None
    primary_image_new_index: int | None = None