from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class ProfileOut(BaseModel):
    id: UUID
    display_name: str
    model_config = ConfigDict(from_attributes=True)


class RegisterIn(BaseModel):
    email: EmailStr
    display_name: str = Field(min_length=2, max_length=80)
    password: str = Field(min_length=8, max_length=128)


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class ForgotPasswordIn(BaseModel):
    email: EmailStr


class ResetPasswordIn(BaseModel):
    token: str = Field(min_length=20, max_length=200)
    password: str = Field(min_length=8, max_length=128)


class AuthOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    profile: ProfileOut
    message: str | None = None
    verification_url: str | None = None


class ProfileUpdateIn(BaseModel):
    display_name: str = Field(min_length=2, max_length=80)


class CitationOut(BaseModel):
    marker: str
    document_id: UUID
    title: str
    page_number: int | None = None
    quote: str


class MessageOut(BaseModel):
    id: str
    role: str
    content: str
    sources: list[CitationOut] = Field(default_factory=list)
    created_at: datetime


class DocumentOut(BaseModel):
    id: UUID
    title: str
    file_name: str
    mime_type: str
    file_size_bytes: int
    status: str
    page_count: int | None
    chunk_count: int
    character_count: int
    error_message: str | None
    created_at: datetime
    indexed_at: datetime | None
    model_config = ConfigDict(from_attributes=True)


class ChatIn(BaseModel):
    question: str = Field(min_length=1, max_length=12000)
